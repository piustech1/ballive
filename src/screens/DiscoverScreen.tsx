import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
} from 'react-native';
import { RotateCcw } from 'lucide-react-native';
import Colors from '../theme/colors';
import { DiscoverHeader } from '../features/discover/DiscoverHeader';
import { ExploreCompetitions } from '../features/discover/ExploreCompetitions';
import { SportsScheduleTimeline } from '../features/discover/SportsScheduleTimeline';
import { PopularTeams } from '../features/discover/PopularTeams';
import { UpcomingHighlights } from '../features/discover/UpcomingHighlights';
import { AppEmptyState } from '../components/common/AppEmptyState';
import {
  EXPLORE_COMPETITIONS,
  POPULAR_TEAMS,
  UPCOMING_HIGHLIGHTS,
  DiscoverCompetition,
  PopularTeam,
  DiscoverMatchup,
} from '../constants/discoverData';
import { LiveMatch } from '../constants/mockData';

import { useAppNavigationActions } from '../navigation/NavigationContext';
import { navigateToMatch, findCompetitionById } from '../navigation/navHelpers';
import { useProfile } from '../hooks/useProfile';
import { streamingApiService } from '../services/streamingApiService';
import { startupPreloader } from '../services/startupPreloader';
import { sportsApiService, GlobalSearchResult } from '../services/sportsApiService';
import { popularTeamsService } from '../services/popularTeamsService';
import { normalizeLeagueId, normalizeTeamId } from '../services/profileStorage';
import {
  sortMatchesWithLiveFirst,
  sortUpcomingChronologically,
  hasMatchEnded,
  deduplicateMatchups,
} from '../utils/matchStatus';
import { isValidFixture } from '../utils/fixtureValidator';
import { DiscoverSkeleton, ScheduleSectionSkeleton } from '../components/common/SkeletonLoader';

function toLiveAndUpcomingMatchups(matches: LiveMatch[]) {
  const validMatches = deduplicateMatchups(
    matches.filter(m => isValidFixture(m) && !hasMatchEnded(m) && m.status !== 'FT')
  );
  const all = validMatches.map(m => streamingApiService.convertLiveMatchToMatchup(m));
  const upcomingOnly = all.filter(m => m.status === 'UPCOMING');
  return {
    allSorted: sortMatchesWithLiveFirst(all),
    upcomingSorted: sortUpcomingChronologically(upcomingOnly),
  };
}

interface DiscoverScreenProps {
  isFocused?: boolean;
}

export const DiscoverScreen: React.FC<DiscoverScreenProps> = React.memo(({ isFocused = true }) => {
  const { navigate } = useAppNavigationActions();
  const { profile, toggleMatchReminder, isTeamFollowed, isLeagueFollowed } = useProfile();
  const [searchQuery, setSearchQuery] = useState('');

  const [dynamicPopularTeams, setDynamicPopularTeams] = useState<PopularTeam[]>(() =>
    popularTeamsService.getCachedPopularTeams()
  );
  const [liveHighlights, setLiveHighlights] = useState<DiscoverMatchup[]>(() => {
    const cached = streamingApiService.getCachedLiveMatches();
    return cached && cached.length > 0
      ? sortMatchesWithLiveFirst(
          cached
            .filter(m => isValidFixture(m) && !hasMatchEnded(m) && m.status !== 'FT')
            .map(m => streamingApiService.convertLiveMatchToMatchup(m))
        )
      : [];
  });
  const [upcomingScheduleMatches, setUpcomingScheduleMatches] = useState<DiscoverMatchup[]>(() => {
    const cached = streamingApiService.getCachedUpcomingMatches();
    return cached && cached.length > 0
      ? sortUpcomingChronologically(
          cached
            .filter(m => m.status === 'UPCOMING' && !hasMatchEnded(m) && isValidFixture(m))
            .map(m => streamingApiService.convertLiveMatchToMatchup(m))
        )
      : [];
  });

  const [isLoadingStreams, setIsLoadingStreams] = useState(
    () => streamingApiService.getCachedLiveMatches().length === 0 && streamingApiService.getCachedUpcomingMatches().length === 0
  );
  const [globalSearchResults, setGlobalSearchResults] = useState<GlobalSearchResult[]>([]);

  const isFocusedRef = React.useRef(isFocused);
  isFocusedRef.current = isFocused;
  const pendingStreamSyncRef = React.useRef<{ live: LiveMatch[]; upcoming: LiveMatch[] } | null>(null);

  const applyStreamPool = useCallback((live: LiveMatch[], upcoming?: LiveMatch[]) => {
    if (Array.isArray(live)) {
      const { allSorted, upcomingSorted } = toLiveAndUpcomingMatchups(live);
      setLiveHighlights(allSorted);
      if (upcomingSorted.length > 0) {
        setUpcomingScheduleMatches(upcomingSorted);
      }
      setIsLoadingStreams(false);
    } else if (upcoming && upcoming.length > 0) {
      const upSorted = sortUpcomingChronologically(
        upcoming
          .filter(m => m.status === 'UPCOMING' && !hasMatchEnded(m) && isValidFixture(m))
          .map(m => streamingApiService.convertLiveMatchToMatchup(m))
      );
      if (upSorted.length > 0) {
        setUpcomingScheduleMatches(upSorted);
        setIsLoadingStreams(false);
      }
    }
  }, []);

  // Flush any deferred stream updates immediately when Discover becomes focused
  useEffect(() => {
    if (isFocused && pendingStreamSyncRef.current) {
      const pending = pendingStreamSyncRef.current;
      pendingStreamSyncRef.current = null;
      applyStreamPool(pending.live, pending.upcoming);
    }
  }, [isFocused, applyStreamPool]);

  // Subscribe cleanly to shared in-memory caches so Home/disk updates arrive automatically without refetching
  useEffect(() => {
    let isMounted = true;

    const unsubTeams = popularTeamsService.subscribe(teams => {
      if (isMounted && teams.length > 0) {
        setDynamicPopularTeams(teams);
      }
    });

    const unsubStreams = streamingApiService.subscribe((live, upcoming) => {
      if (!isMounted) return;
      if (!isFocusedRef.current) {
        pendingStreamSyncRef.current = { live, upcoming };
        return;
      }
      applyStreamPool(live, upcoming);
    });

    // Hydrate disk caches & trigger stale-while-revalidate refresh only when TTL expired
    streamingApiService.initDiskCache().catch(() => {});
    popularTeamsService.init().catch(() => {});

    streamingApiService
      .getLiveMatches()
      .then(matches => {
        if (!isMounted) return;
        if (matches && matches.length > 0) {
          startupPreloader.preloadMatches(matches);
          if (!isFocusedRef.current) {
            pendingStreamSyncRef.current = { live: matches, upcoming: [] };
            return;
          }
          const { allSorted, upcomingSorted } = toLiveAndUpcomingMatchups(matches);
          setLiveHighlights(allSorted);
          if (upcomingSorted.length > 0) {
            setUpcomingScheduleMatches(upcomingSorted);
          }
        }
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setIsLoadingStreams(false);
      });

    if (!popularTeamsService.isCacheFresh()) {
      popularTeamsService
        .getPopularTeams()
        .then(teams => {
          if (isMounted && teams && teams.length > 0) {
            setDynamicPopularTeams(teams);
          }
        })
        .catch(() => {});
    }

    return () => {
      isMounted = false;
      unsubTeams();
      unsubStreams();
    };
  }, [applyStreamPool]);

  const query = searchQuery.trim().toLowerCase();

  useEffect(() => {
    if (!query || query.length < 2) {
      setGlobalSearchResults([]);
      return;
    }

    const timer = setTimeout(() => {
      sportsApiService
        .searchGlobalTeamsAndLeagues(query)
        .then(results => setGlobalSearchResults(results))
        .catch(() => setGlobalSearchResults([]));
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  const filteredCompetitions = useMemo(() => {
    const base = !query
      ? EXPLORE_COMPETITIONS
      : EXPLORE_COMPETITIONS.filter(
          c =>
            c.name.toLowerCase().includes(query) ||
            c.country.toLowerCase().includes(query) ||
            c.shortName.toLowerCase().includes(query)
        );

    const dynamicComps: DiscoverCompetition[] = globalSearchResults
      .filter(r => r.type === 'competition')
      .map(r => {
        const canonical = findCompetitionById(r.leagueKey || r.name, {
          logoUrl: r.logo,
          sport: (r.sport as any) || 'soccer',
          country: r.country || r.category,
        });
        return {
          ...canonical,
          id: r.leagueKey ? normalizeLeagueId(r.leagueKey) : canonical.id,
          name: r.name,
          logoUrl: r.logo || canonical.logoUrl,
        };
      });

    const combined = [...base];
    dynamicComps.forEach(dc => {
      if (!combined.some(existing => existing.name.toLowerCase() === dc.name.toLowerCase() || existing.id === dc.id)) {
        combined.push(dc);
      }
    });

    // Personalisation: followed competitions surface first without hiding the rest
    const followed = combined.filter(c => isLeagueFollowed(c));
    const rest = combined.filter(c => !isLeagueFollowed(c));
    return [...followed, ...rest];
  }, [query, globalSearchResults, profile.followedLeagueIds]);

  const filteredTeams = useMemo(() => {
    const pool = dynamicPopularTeams.length > 0 ? dynamicPopularTeams : POPULAR_TEAMS;
    const base = !query
      ? pool
      : pool.filter(
          t =>
            t.name.toLowerCase().includes(query) ||
            t.country.toLowerCase().includes(query) ||
            t.shortName.toLowerCase().includes(query) ||
            (t.competitionName || '').toLowerCase().includes(query)
        );

    const dynamicTeams: PopularTeam[] = globalSearchResults
      .filter(r => r.type === 'team')
      .map(r => ({
        id: normalizeTeamId(`team-${r.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`),
        name: r.name,
        shortName: r.name.substring(0, 3).toUpperCase(),
        country: r.category || (r.sport ? r.sport.toUpperCase() : 'International'),
        crestUrl: r.logo,
        competitionId: r.leagueKey,
        competitionName: r.category,
        espnId: r.espnId,
        espnSport: r.espnSport,
        espnLeague: r.espnLeague,
        sport: (r.sport as any) || 'soccer',
      }));

    const combined = [...base];
    dynamicTeams.forEach(dt => {
      if (!combined.some(existing => existing.name.toLowerCase() === dt.name.toLowerCase() || existing.id === dt.id)) {
        combined.push(dt);
      }
    });

    // Personalisation: followed teams surface first without hiding the rest
    const followed = combined.filter(t => isTeamFollowed(t));
    const rest = combined.filter(t => !isTeamFollowed(t));
    return [...followed, ...rest];
  }, [dynamicPopularTeams, query, globalSearchResults, profile.followedTeamIds]);

  const filteredMatchups = useMemo(() => {
    const list = (liveHighlights.length > 0 ? liveHighlights : UPCOMING_HIGHLIGHTS).filter(isValidFixture);
    const base = !query
      ? list
      : list.filter(
          m =>
            m.competition.toLowerCase().includes(query) ||
            m.homeTeam.name.toLowerCase().includes(query) ||
            m.awayTeam.name.toLowerCase().includes(query) ||
            m.venue.toLowerCase().includes(query)
        );

    // Personalisation: followed teams/competitions surface first without hiding the rest
    const followed: typeof base = [];
    const rest: typeof base = [];
    base.forEach(m => {
      const isFollowed =
        isTeamFollowed(m.homeTeam.name) ||
        isTeamFollowed(m.awayTeam.name) ||
        isLeagueFollowed(m.competition);
      (isFollowed ? followed : rest).push(m);
    });

    return [...sortMatchesWithLiveFirst(followed), ...sortMatchesWithLiveFirst(rest)];
  }, [liveHighlights, query, profile.followedTeamIds, profile.followedLeagueIds]);

  const isSearchActive = query.length > 0;
  const hasNoResults =
    isSearchActive &&
    filteredCompetitions.length === 0 &&
    filteredTeams.length === 0 &&
    filteredMatchups.length === 0;

  const handleCompetitionPress = useCallback(
    (comp: DiscoverCompetition) => {
      navigate({ name: 'CompetitionDetails', params: { competition: comp } });
    },
    [navigate]
  );

  const handleSeeAllCompetitions = useCallback(() => {
    navigate({ name: 'AllCompetitions' });
  }, [navigate]);

  const handleTeamPress = useCallback(
    (team: PopularTeam) => {
      navigate({ name: 'TeamDetails', params: { team } });
    },
    [navigate]
  );

  const handleViewAllTeams = useCallback(() => {
    navigate({ name: 'AllTeams' });
  }, [navigate]);

  const handleMatchDetailsPress = useCallback(
    (matchup: DiscoverMatchup) => {
      navigateToMatch(navigate, matchup);
    },
    [navigate]
  );

  const handleReminderToggle = useCallback(
    (matchup: DiscoverMatchup) => {
      toggleMatchReminder(matchup);
    },
    [toggleMatchReminder]
  );

  const handleNotificationsPress = useCallback(() => {
    navigate({ name: 'Notifications' });
  }, [navigate]);

  const handleViewAllStreams = useCallback(() => {
    navigate({ name: 'AllLiveStreams' });
  }, [navigate]);

  const showInitialFullSkeleton =
    !isSearchActive &&
    isLoadingStreams &&
    liveHighlights.length === 0 &&
    upcomingScheduleMatches.length === 0 &&
    !popularTeamsService.isCacheFresh();

  return (
    <View style={styles.container}>
      <DiscoverHeader
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onNotificationsPress={handleNotificationsPress}
        isActive={isFocused}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {hasNoResults ? (
          <AppEmptyState
            variant="search"
            title="No results found"
            subtitle={`We couldn't find any teams, competitions, or matches matching "${searchQuery}".`}
            actionLabel="Clear search"
            ActionIcon={RotateCcw}
            onAction={() => setSearchQuery('')}
          />
        ) : showInitialFullSkeleton ? (
          <DiscoverSkeleton />
        ) : (
          <>
            {filteredCompetitions.length > 0 && (
              <ExploreCompetitions
                competitions={filteredCompetitions}
                onSeeAllPress={handleSeeAllCompetitions}
                onCompetitionPress={handleCompetitionPress}
              />
            )}

            {!isSearchActive && (
              upcomingScheduleMatches.length > 0 ? (
                <SportsScheduleTimeline
                  matches={upcomingScheduleMatches}
                  onMatchPress={handleMatchDetailsPress}
                />
              ) : isLoadingStreams ? (
                <ScheduleSectionSkeleton />
              ) : null
            )}

            {filteredTeams.length > 0 && (
              <PopularTeams
                teams={filteredTeams}
                onViewAllPress={handleViewAllTeams}
                onTeamPress={handleTeamPress}
              />
            )}

            {filteredMatchups.length > 0 && (
              <UpcomingHighlights
                matchups={filteredMatchups}
                onViewAllPress={handleViewAllStreams}
                onMatchDetailsPress={handleMatchDetailsPress}
                onWatchPress={handleMatchDetailsPress}
                onReminderToggle={handleReminderToggle}
              />
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 28,
  },
});
