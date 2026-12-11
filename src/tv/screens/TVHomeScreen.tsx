import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, AppState } from 'react-native';
import { TVFrostedHeader } from '../components/TVFrostedHeader';
import { TVGlassNav } from '../components/TVGlassNav';
import { TVFocusable } from '../components/TVFocusable';
import { TVType, TV_SAFE_MARGIN } from '../theme/tvTheme';
import Colors from '../../theme/colors';
import { TabDestination } from '../../components/navigation/BottomNavigation';
import { UniversalMatchCard } from '../../components/common/UniversalMatchCard';
import { COMPETITION_BRAND_ASSETS } from '../../constants/competitionAssets';
import { LiveMatch } from '../../constants/mockData';
import { useAppNavigationActions } from '../../navigation/NavigationContext';
import { navigateToMatch } from '../../navigation/navHelpers';
import { useMatchOfTheDay } from '../../hooks/useMatchOfTheDay';
import { useProfile } from '../../hooks/useProfile';
import { playerAssetService } from '../../services/playerAssetService';
import { streamingApiService } from '../../services/streamingApiService';
import { sortMatchesWithLiveFirst, hasMatchEnded } from '../../utils/matchStatus';
import { getCategoryHeaderMeta } from '../../utils/categoryFilter';

interface TVHomeScreenProps {
  activeTab: TabDestination;
  onSelectTab: (tab: TabDestination) => void;
}

export const TVHomeScreen: React.FC<TVHomeScreenProps> = ({ activeTab, onSelectTab }) => {
  const { navigate } = useAppNavigationActions();
  const { profile, isTeamFollowed, isLeagueFollowed } = useProfile();

  const [liveMatches, setLiveMatches] = useState<LiveMatch[]>(() =>
    streamingApiService
      .getCachedLiveMatches()
      .filter(m => !hasMatchEnded(m) && streamingApiService.isActiveNonEndedMatch(m))
  );

  const loadRealMatches = useCallback(async (forceRefresh = false) => {
    try {
      const fresh = await streamingApiService.getLiveMatches(forceRefresh);
      setLiveMatches(fresh.filter(m => !hasMatchEnded(m) && streamingApiService.isActiveNonEndedMatch(m)));
    } catch {
      // keep showing whatever is already cached
    }
  }, []);

  const appStateRef = useRef(AppState.currentState);
  useEffect(() => {
    loadRealMatches(false);
    const timer = setInterval(() => {
      if (appStateRef.current === 'active') loadRealMatches(false);
    }, 25000);
    const sub = AppState.addEventListener('change', s => {
      appStateRef.current = s;
    });
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [loadRealMatches]);

  const sortedMatches = useMemo(() => {
    const followed: LiveMatch[] = [];
    const rest: LiveMatch[] = [];
    liveMatches.forEach(m => {
      const isFollowed = isTeamFollowed(m.homeTeam) || isTeamFollowed(m.awayTeam) || isLeagueFollowed(m.competition);
      (isFollowed ? followed : rest).push(m);
    });
    return [...sortMatchesWithLiveFirst(followed), ...sortMatchesWithLiveFirst(rest)];
  }, [liveMatches, profile.followedTeamIds, profile.followedLeagueIds, isTeamFollowed, isLeagueFollowed]);

  const { motdMatch } = useMatchOfTheDay(liveMatches);
  const upcomingRow = useMemo(() => sortedMatches.filter(m => m.id !== motdMatch?.id).slice(0, 8), [sortedMatches, motdMatch]);

  const heroSource = useMemo(
    () => playerAssetService.getAthletePool({ screen: 'home', sport: 'soccer' })[0]?.source,
    []
  );

  const handleCategorySelect = useCallback(
    (categoryId: string) => {
      const meta = getCategoryHeaderMeta(categoryId);
      navigate({ name: 'CategoryMatches', params: { categoryId, title: meta.title, sport: meta.sport } });
    },
    [navigate]
  );

  return (
    <View style={styles.container}>
      {heroSource ? (
        <TVFrostedHeader source={heroSource} heightPercent={36}>
          <View style={styles.headerContent}>
            <TVGlassNav activeTab={activeTab} onSelectTab={onSelectTab} />
          </View>
        </TVFrostedHeader>
      ) : (
        <View style={[styles.headerFallback, { height: '36%' }]}>
          <View style={styles.headerContent}>
            <TVGlassNav activeTab={activeTab} onSelectTab={onSelectTab} />
          </View>
        </View>
      )}

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={{ height: '34%' }} />

        <Text style={styles.sectionTitle}>Categories</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catRow}>
          {COMPETITION_BRAND_ASSETS.filter(c => c.cover).slice(0, 12).map(cat => (
            <TVFocusable
              key={cat.id}
              style={styles.catTile}
              focusedStyle={styles.catTileFocused}
              onPress={() => handleCategorySelect(cat.id)}
              accessibilityRole="button"
              accessibilityLabel={cat.label}
            >
              <Image source={cat.cover} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
              <View style={styles.catLabelWrap}>
                <Text style={styles.catLabel} numberOfLines={1}>{cat.label}</Text>
              </View>
            </TVFocusable>
          ))}
        </ScrollView>

        {motdMatch ? (
          <>
            <View style={styles.motdHeaderRow}>
              <Text style={styles.sectionTitle}>Match of the day</Text>
              <View style={styles.featuredBadge}>
                <Text style={styles.featuredBadgeText}>FEATURED</Text>
              </View>
            </View>
            <UniversalMatchCard
              match={motdMatch}
              layout="featured"
              focusable
              style={styles.motdCard}
              focusedStyle={styles.cardFocused}
              onPress={() => navigateToMatch(navigate, motdMatch)}
            />
          </>
        ) : null}

        <Text style={styles.sectionTitle}>Live &amp; Upcoming</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.matchRow}>
          {upcomingRow.map(match => (
            <UniversalMatchCard
              key={match.id}
              match={match}
              layout="carousel"
              focusable
              style={styles.matchCard}
              focusedStyle={styles.cardFocused}
              onPress={() => navigateToMatch(navigate, match)}
            />
          ))}
        </ScrollView>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  headerFallback: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    backgroundColor: Colors.surfaceCard,
  },
  headerContent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: TV_SAFE_MARGIN,
    paddingTop: TV_SAFE_MARGIN * 0.6,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: TV_SAFE_MARGIN,
    paddingBottom: TV_SAFE_MARGIN,
  },
  sectionTitle: {
    fontSize: TVType.sectionTitle,
    fontWeight: '700',
    color: '#E5E1F5',
    marginBottom: 14,
  },
  catRow: {
    gap: 14,
    paddingBottom: 28,
  },
  catTile: {
    width: 220,
    height: 124,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: Colors.surfaceCard,
  },
  catTileFocused: {
    borderRadius: 12,
  },
  catLabelWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(10,9,16,0.76)',
    paddingVertical: 6,
    alignItems: 'center',
  },
  catLabel: {
    fontSize: TVType.micro,
    fontWeight: '700',
    color: '#ECE9FA',
  },
  motdHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  featuredBadge: {
    backgroundColor: 'rgba(121, 82, 252, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(121, 82, 252, 0.3)',
    marginBottom: 14,
  },
  featuredBadgeText: {
    fontSize: TVType.micro,
    fontWeight: '800',
    color: '#A5B4FC',
  },
  motdCard: {
    width: '100%',
    height: 220,
    marginBottom: 28,
  },
  matchRow: {
    gap: 16,
    paddingBottom: 12,
  },
  matchCard: {
    width: 320,
    height: 190,
  },
  cardFocused: {
    borderWidth: 3,
    borderColor: Colors.categoryPremierLeague,
    shadowColor: Colors.categoryPremierLeague,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 14,
    elevation: 10,
    transform: [{ scale: 1.035 }],
  },
});

export default TVHomeScreen;
