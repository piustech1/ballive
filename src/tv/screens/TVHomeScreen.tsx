import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  ListRenderItem,
  Image,
  AppState,
  Platform,
  useWindowDimensions,
  findNodeHandle,
} from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { CompetitionBrandAsset } from '../../constants/competitionAssets';
import { TVFrostedHeader } from '../components/TVFrostedHeader';
import { TVGlassNav } from '../components/TVGlassNav';
import { TVFocusable } from '../components/TVFocusable';
import { TVMatchOfTheDayBento } from '../components/TVMatchOfTheDayBento';
import { TVType } from '../theme/tvTheme';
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

// Horizontal carousels bleed to the real screen edge; only a small lead-in/out inset, not the
// full safe-margin — the screen edge itself is what stops them, not an internal container.
const EDGE_INSET = 24;
const TEXT_INSET = 32;

export const TVHomeScreen: React.FC<TVHomeScreenProps> = ({ activeTab, onSelectTab }) => {
  const { navigate } = useAppNavigationActions();
  const { profile, isTeamFollowed, isLeagueFollowed } = useProfile();
  const { height: windowHeight } = useWindowDimensions();
  const headerHeight = Math.round(windowHeight * 0.36);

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

  const heroSources = useMemo(
    () => playerAssetService.getAthletePool({ screen: 'home', sport: 'soccer' }).map(a => a.source),
    []
  );

  const handleCategorySelect = useCallback(
    (categoryId: string) => {
      const meta = getCategoryHeaderMeta(categoryId);
      navigate({ name: 'CategoryMatches', params: { categoryId, title: meta.title, sport: meta.sport } });
    },
    [navigate]
  );

  // Full list, matching mobile — no arbitrary cutoff. Categories has no "view all" destination,
  // so the last tile traps RIGHT on itself (self-referencing nextFocusRight) instead of letting
  // Android's geometric focus-search jump focus somewhere unrelated on screen.
  const categories = COMPETITION_BRAND_ASSETS;
  const lastCategoryId = categories[categories.length - 1]?.id;
  const lastCatRef = useRef<any>(null);
  const [lastCatHandle, setLastCatHandle] = useState<number | null>(null);
  useEffect(() => {
    setLastCatHandle(null);
    const t = setTimeout(() => {
      const handle = lastCatRef.current ? findNodeHandle(lastCatRef.current) : null;
      if (handle) setLastCatHandle(handle);
    }, 50);
    return () => clearTimeout(t);
  }, [lastCategoryId]);

  const catKeyExtractor = useCallback((item: CompetitionBrandAsset) => item.id, []);
  const catStride = 220 + 14;
  const catGetItemLayout = useCallback(
    (_: ArrayLike<CompetitionBrandAsset> | null | undefined, index: number) => ({
      length: catStride,
      offset: catStride * index,
      index,
    }),
    [catStride]
  );
  const renderCatItem: ListRenderItem<CompetitionBrandAsset> = useCallback(
    ({ item: cat }) => {
      const isLast = cat.id === lastCategoryId;
      return (
        <TVFocusable
          ref={isLast ? lastCatRef : undefined}
          style={[styles.catTile, cat.surfaceColor ? { backgroundColor: cat.surfaceColor } : null]}
          focusedStyle={styles.catTileFocused}
          nextFocusRight={isLast ? lastCatHandle : undefined}
          onPress={() => handleCategorySelect(cat.id)}
          accessibilityRole="button"
          accessibilityLabel={cat.label}
        >
          {cat.cover ? (
            <Image
              source={cat.cover}
              style={styles.catImage}
              resizeMode="cover"
              resizeMethod="resize"
              fadeDuration={0}
            />
          ) : cat.logo ? (
            <View style={styles.catLogoWrap}>
              <Image
                source={cat.logo}
                style={styles.catLogo}
                resizeMode="contain"
                resizeMethod="resize"
                fadeDuration={0}
              />
            </View>
          ) : null}
          <View style={styles.catLabelWrap}>
            <Text style={styles.catLabel} numberOfLines={1}>{cat.label}</Text>
          </View>
        </TVFocusable>
      );
    },
    [handleCategorySelect, lastCategoryId, lastCatHandle]
  );

  const matchKeyExtractor = useCallback((item: LiveMatch) => item.id, []);
  const matchStride = 320 + 16;
  const matchGetItemLayout = useCallback(
    (_: ArrayLike<LiveMatch> | null | undefined, index: number) => ({
      length: matchStride,
      offset: matchStride * index,
      index,
    }),
    [matchStride]
  );
  const renderMatchItem: ListRenderItem<LiveMatch> = useCallback(
    ({ item: match }) => (
      <UniversalMatchCard
        match={match}
        layout="carousel"
        focusable
        style={styles.matchCard}
        focusedStyle={styles.cardFocused}
        onPress={() => navigateToMatch(navigate, match)}
      />
    ),
    [navigate]
  );

  const handleViewAllLiveStreams = useCallback(() => {
    navigate({ name: 'AllLiveStreams' });
  }, [navigate]);

  const seeAllMatchesFooter = useMemo(
    () => (
      <TVFocusable
        style={styles.seeAllTile}
        focusedStyle={styles.catTileFocused}
        onPress={handleViewAllLiveStreams}
        accessibilityRole="button"
        accessibilityLabel="See all live and upcoming matches"
      >
        <ChevronRight size={28} color="#FFFFFF" strokeWidth={2.4} />
        <Text style={styles.seeAllLabel}>See All</Text>
      </TVFocusable>
    ),
    [handleViewAllLiveStreams]
  );

  return (
    <View style={styles.container}>
      <View style={{ height: headerHeight }}>
        {heroSources.length > 0 ? (
          <TVFrostedHeader sources={heroSources} heightPercent={100}>
            <View style={styles.headerContent}>
              <TVGlassNav activeTab={activeTab} onSelectTab={onSelectTab} />
            </View>
          </TVFrostedHeader>
        ) : (
          <View style={[styles.headerFallback, { height: '100%' }]}>
            <View style={styles.headerContent}>
              <TVGlassNav activeTab={activeTab} onSelectTab={onSelectTab} />
            </View>
          </View>
        )}
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.sectionTitle, styles.textInset]}>Categories</Text>
        <FlatList
          horizontal
          data={categories}
          keyExtractor={catKeyExtractor}
          renderItem={renderCatItem}
          getItemLayout={catGetItemLayout}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catRow}
          initialNumToRender={4}
          maxToRenderPerBatch={3}
          windowSize={3}
          removeClippedSubviews={Platform.OS === 'android'}
        />

        {motdMatch ? (
          <View style={styles.textInset}>
            <View style={styles.motdHeaderRow}>
              <Text style={[styles.sectionTitle, { marginBottom: 0 }]}>MATCH OF THE DAY</Text>
              <View style={styles.featuredBadge}>
                <Text style={styles.featuredBadgeText}>FEATURED</Text>
              </View>
            </View>
            <View style={{ marginTop: 14, marginBottom: 28 }}>
              <TVMatchOfTheDayBento
                match={motdMatch}
                onPressWatch={() => navigateToMatch(navigate, motdMatch)}
                onPressDetails={() => navigate({ name: 'MatchDetails', params: { matchup: motdMatch } })}
              />
            </View>
          </View>
        ) : null}

        <Text style={[styles.sectionTitle, styles.textInset]}>Live &amp; Upcoming</Text>
        <FlatList
          horizontal
          data={upcomingRow}
          keyExtractor={matchKeyExtractor}
          renderItem={renderMatchItem}
          getItemLayout={matchGetItemLayout}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.matchRow}
          ListFooterComponent={seeAllMatchesFooter}
          initialNumToRender={3}
          maxToRenderPerBatch={3}
          windowSize={3}
          removeClippedSubviews={Platform.OS === 'android'}
        />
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
    backgroundColor: Colors.surfaceCard,
  },
  headerContent: {
    ...StyleSheet.absoluteFillObject,
    paddingHorizontal: TEXT_INSET,
    paddingTop: TEXT_INSET * 0.6,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 20,
    paddingBottom: 40,
  },
  textInset: {
    paddingHorizontal: TEXT_INSET,
  },
  sectionTitle: {
    fontSize: TVType.sectionTitle,
    fontWeight: '700',
    color: '#E5E1F5',
    marginBottom: 14,
  },
  catRow: {
    gap: 14,
    paddingHorizontal: EDGE_INSET,
    paddingBottom: 28,
  },
  catTile: {
    width: 220,
    height: 124,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: Colors.surfaceCard,
  },
  catImage: {
    width: 220,
    height: 124,
  },
  catLogoWrap: {
    width: 220,
    height: 124,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catLogo: {
    width: 110,
    height: 80,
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
    paddingHorizontal: EDGE_INSET,
    paddingBottom: 12,
  },
  matchCard: {
    width: 320,
    height: 190,
  },
  cardFocused: {
    borderWidth: 3,
    borderColor: Colors.categoryPremierLeague,
    borderRadius: 18,
  },
  seeAllTile: {
    width: 110,
    height: 124,
    borderRadius: 12,
    backgroundColor: Colors.surfaceCard,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  seeAllLabel: {
    fontSize: TVType.micro,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

export default TVHomeScreen;
