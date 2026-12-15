import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  RefreshControl,
  AppState,
} from 'react-native';
import Colors from '../theme/colors';
import { Header } from '../components/common/Header';
import { CompetitionCategories } from '../features/home/CompetitionCategories';
import { LiveStreamsSection } from '../features/home/LiveStreamsSection';
import { LiveMatch } from '../constants/mockData';

import { useAppNavigationActions } from '../navigation/NavigationContext';
import { navigateToMatch } from '../navigation/navHelpers';
import { useMatchOfTheDay } from '../hooks/useMatchOfTheDay';
import { useProfile } from '../hooks/useProfile';
import { MatchOfTheDayTicker } from '../features/home/MatchOfTheDayTicker';
import { FilterBottomSheet } from '../features/home/FilterBottomSheet';
import { QuickAccessLauncher } from '../features/home/QuickAccessLauncher';
import { streamingApiService } from '../services/streamingApiService';
import { startupPreloader } from '../services/startupPreloader';
import {
  sortMatchesWithLiveFirst,
  hasMatchEnded,
  deduplicateMatchups,
} from '../utils/matchStatus';
import { getCategoryHeaderMeta, matchesCategoryFilter } from '../utils/categoryFilter';

interface HomeScreenProps {
  isFocused?: boolean;
}

export const HomeScreen: React.FC<HomeScreenProps> = React.memo(({ isFocused = true }) => {
  const { navigate } = useAppNavigationActions();
  const { profile, isTeamFollowed, isLeagueFollowed } = useProfile();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

  // Live & Upcoming match state with real API wiring and automatic FT eviction (zero mock data)
  const [liveMatches, setLiveMatches] = useState<LiveMatch[]>(() =>
    deduplicateMatchups(
      streamingApiService
        .getCachedLiveMatches()
        .filter(m => !hasMatchEnded(m) && streamingApiService.isActiveNonEndedMatch(m))
    )
  );
  const [isLoading, setIsLoading] = useState(() => streamingApiService.getCachedLiveMatches().length === 0);
  const [hasLoadError, setHasLoadError] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadRealMatches = useCallback(async (forceRefresh = false) => {
    try {
      const fresh = await streamingApiService.getLiveMatches(forceRefresh);
      const active = deduplicateMatchups(
        fresh.filter(m => !hasMatchEnded(m) && streamingApiService.isActiveNonEndedMatch(m))
      );
      setHasLoadError(false);
      setLiveMatches(active);
      if (active.length > 0) {
        startupPreloader.preloadMatches(active);
      }
    } catch {
      setHasLoadError(true);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = streamingApiService.subscribe(live => {
      if (!Array.isArray(live)) return;
      const active = deduplicateMatchups(
        live.filter(m => streamingApiService.isActiveNonEndedMatch(m))
      );
      setLiveMatches(active);
      if (active.length > 0) {
        setIsLoading(false);
      }
    });
    return unsubscribe;
  }, []);

  const appStateRef = useRef(AppState.currentState);
  useEffect(() => {
    if (!isFocused) return;

    loadRealMatches(false);

    let timer: ReturnType<typeof setInterval> | null = null;
    const startPolling = () => {
      if (timer) clearInterval(timer);
      timer = setInterval(() => {
        if (appStateRef.current === 'active') {
          loadRealMatches(false);
        }
      }, 25000);
    };

    if (appStateRef.current === 'active') {
      startPolling();
    }

    const appSub = AppState.addEventListener('change', nextState => {
      appStateRef.current = nextState;
      if (nextState === 'active') {
        loadRealMatches(false);
        startPolling();
      } else if (timer) {
        clearInterval(timer);
        timer = null;
      }
    });

    return () => {
      if (timer) clearInterval(timer);
      appSub.remove();
    };
  }, [isFocused, loadRealMatches]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([loadRealMatches(true), refreshMotd()]);
    setIsRefreshing(false);
  };

  // Modal bottom sheet states
  const [isFilterSheetVisible, setIsFilterSheetVisible] = useState(false);
  const [isQuickAccessVisible, setIsQuickAccessVisible] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');
  const [competitionFilter, setCompetitionFilter] = useState('all');

  // Filter live matches based on search query, category, and bottom sheet filter (always stripping ended FT fixtures)
  const filteredMatches = useMemo(() => {
    const filtered = liveMatches.filter(match => {
      if (!match || !match.homeTeam || !match.awayTeam) return false;
      const hClean = match.homeTeam.trim().toLowerCase();
      const aClean = match.awayTeam.trim().toLowerCase();
      if (!hClean || !aClean || hClean === aClean) return false;

      if (hasMatchEnded(match) || !streamingApiService.isActiveNonEndedMatch(match)) {
        return false;
      }

      const compLower = (match.competition || '').toLowerCase();
      if (/\b(f1|formula\s*1|motogp|nascar|indycar|motorsport)\b/i.test(`${match.sport || ''} ${compLower} ${match.title || ''}`)) {
        return false;
      }

      // Search query filtering
      const matchesSearch =
        !searchQuery.trim() ||
        match.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        match.competition.toLowerCase().includes(searchQuery.toLowerCase()) ||
        match.homeTeam.toLowerCase().includes(searchQuery.toLowerCase()) ||
        match.awayTeam.toLowerCase().includes(searchQuery.toLowerCase());

      // Category filtering (shared across Home and CategoryMatchesScreen)
      const cat = selectedCategoryId || (competitionFilter !== 'all' ? competitionFilter : null);
      const matchesCategory = matchesCategoryFilter(match, cat);

      // Status filtering (always excludes FT/ended in active feed)
      const isLiveNow = match.status === 'LIVE' || Boolean(match.isLive);
      let matchesStatus = true;
      if (statusFilter === 'live') {
        matchesStatus = isLiveNow;
      } else if (statusFilter === 'upcoming') {
        matchesStatus = !isLiveNow && match.status === 'UPCOMING';
      } else if (statusFilter === 'completed') {
        matchesStatus = false;
      }

      return matchesSearch && matchesCategory && matchesStatus;
    });

    // Personalisation: surface followed teams/competitions first without hiding anything else
    const followed: LiveMatch[] = [];
    const rest: LiveMatch[] = [];
    filtered.forEach(match => {
      const isFollowed =
        isTeamFollowed(match.homeTeam) ||
        isTeamFollowed(match.awayTeam) ||
        isLeagueFollowed(match.competition);
      (isFollowed ? followed : rest).push(match);
    });

    return [...sortMatchesWithLiveFirst(followed), ...sortMatchesWithLiveFirst(rest)];
  }, [
    liveMatches,
    searchQuery,
    selectedCategoryId,
    competitionFilter,
    statusFilter,
    profile.followedTeamIds,
    profile.followedLeagueIds,
  ]);

  const handleMatchPress = useCallback((match: LiveMatch) => {
    navigateToMatch(navigate, match);
  }, [navigate]);

  const handleViewAllLiveStreams = useCallback(() => {
    navigate({
      name: 'AllLiveStreams',
      params: { initialSport: selectedCategoryId || 'all' },
    });
  }, [navigate, selectedCategoryId]);

  const handleCategorySelect = useCallback(
    (categoryId: string | null) => {
      const resolvedId = categoryId || 'all';
      const meta = getCategoryHeaderMeta(resolvedId);
      navigate({
        name: 'CategoryMatches',
        params: {
          categoryId: resolvedId,
          title: meta.title,
          sport: meta.sport,
        },
      });
    },
    [navigate]
  );

  const handleFilterPress = useCallback(() => {
    setIsFilterSheetVisible(true);
  }, []);

  const handleMenuPress = useCallback(() => {
    setIsQuickAccessVisible(true);
  }, []);

  const handleNotificationsPress = useCallback(() => {
    navigate({ name: 'Notifications' });
  }, [navigate]);

  const handleResetFilters = useCallback(() => {
    setSearchQuery('');
    setSelectedCategoryId(null);
    setStatusFilter('all');
    setCompetitionFilter('all');
  }, []);

  const isFilterApplied = Boolean(
    searchQuery.trim() ||
    selectedCategoryId ||
    statusFilter !== 'all' ||
    competitionFilter !== 'all'
  );
  const displayedMatches = filteredMatches;

  const { motdMatch, refreshMotd } = useMatchOfTheDay(liveMatches);

  return (
    <View style={styles.container}>
      {/* ── SCREEN HEADER (Status Bar + 2x2 Grid + Bell + Branding + Search + Filter) ── */}
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onFilterPress={handleFilterPress}
        onMenuPress={handleMenuPress}
        onNotificationsPress={handleNotificationsPress}
        isActive={isFocused}
      />

      {/* ── MAIN VERTICAL SCROLLABLE CONTENT ── */}
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor="#7952FC"
            colors={['#7952FC']}
          />
        }
      >
        {/* 1. Categories Section (Rectangular Branded Tiles) */}
        <CompetitionCategories
          selectedCategoryId={selectedCategoryId}
          onSelectCategory={handleCategorySelect}
        />

        {/* 2. Live & Upcoming Streams Section */}
        <LiveStreamsSection
          matches={displayedMatches}
          isLoading={isLoading}
          hasError={hasLoadError}
          onRetry={() => {
            loadRealMatches(true);
          }}
          hasActiveFilter={isFilterApplied}
          onResetFilters={handleResetFilters}
          onViewAllPress={handleViewAllLiveStreams}
          onMatchPress={handleMatchPress}
        />

        {/* 3. Match of the Day (Positioned directly below Live & Upcoming Streams) */}
        <MatchOfTheDayTicker match={motdMatch} />
      </ScrollView>

      {/* ── NATIVE MODAL BOTTOM SHEETS ── */}
      <FilterBottomSheet
        visible={isFilterSheetVisible}
        onClose={() => setIsFilterSheetVisible(false)}
        selectedStatus={statusFilter}
        selectedCompetition={competitionFilter}
        onApply={(status, comp) => {
          setStatusFilter(status);
          setCompetitionFilter(comp);
        }}
      />

      <QuickAccessLauncher
        visible={isQuickAccessVisible}
        onClose={() => setIsQuickAccessVisible(false)}
      />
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
    paddingBottom: 20,
  },
});

export default HomeScreen;
