import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Platform,
  AppState,
  InteractionManager,
} from 'react-native';
import { Tv, Calendar, Radio, RotateCcw } from 'lucide-react-native';
import Colors from '../theme/colors';
import { SecondaryScreenHeader } from '../components/common/SecondaryScreenHeader';
import { UniversalMatchCard } from '../components/common/UniversalMatchCard';
import { MatchCardSkeleton } from '../components/common/SkeletonLoader';
import { AppEmptyState } from '../components/common/AppEmptyState';
import { DiscoverMatchup } from '../constants/discoverData';
import { useAppNavigationActions } from '../navigation/NavigationContext';
import { navigateToMatch } from '../navigation/navHelpers';
import { streamingApiService } from '../services/streamingApiService';
import { sportsApiService } from '../services/sportsApiService';
import {
  deduplicateMatchups,
  sortMatchesWithLiveFirst,
  hasMatchEnded,
  isMatchOnEATDayOffset,
  formatDayPillLabel,
} from '../utils/matchStatus';
import { isValidFixture } from '../utils/fixtureValidator';
import { getCategoryHeaderMeta, matchesCategoryFilter } from '../utils/categoryFilter';

type StatusTab = 'all' | 'live' | 'upcoming';
type DaySelection = 'all' | 0 | 1 | 2;
const DAY_OPTIONS: DaySelection[] = [0, 1, 2, 'all'];

interface CategoryMatchesScreenProps {
  categoryId: string;
  title?: string;
  sport?: string;
}

export const CategoryMatchesScreen: React.FC<CategoryMatchesScreenProps> = ({
  categoryId,
  title,
  sport,
}) => {
  const { navigate } = useAppNavigationActions();
  const headerMeta = useMemo(
    () => getCategoryHeaderMeta(categoryId, title),
    [categoryId, title]
  );

  const [selectedDay, setSelectedDay] = useState<DaySelection>(0);
  const [isManualDay, setIsManualDay] = useState<boolean>(false);
  const [catalogMatches, setCatalogMatches] = useState<DiscoverMatchup[]>(() => {
    const combined = [
      ...streamingApiService.getCachedLiveMatches(),
      ...streamingApiService.getCachedUpcomingMatches(),
    ];
    if (combined.length > 0) {
      return deduplicateMatchups(
        combined
          .filter(m => isValidFixture(m) && !hasMatchEnded(m) && m.status !== 'FT')
          .map(m => streamingApiService.convertLiveMatchToMatchup(m))
          .filter(m => m.status !== 'FT')
      );
    }
    return [];
  });
  const [leagueFixtures, setLeagueFixtures] = useState<DiscoverMatchup[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedTab, setSelectedTab] = useState<StatusTab>('all');

  const loadCategoryData = useCallback(
    async (force = false, targetDay: DaySelection = selectedDay, manual = isManualDay) => {
      try {
        const lowerCat = (categoryId || 'all').toLowerCase().trim();
        const dayOffsetForScoreboard = typeof targetDay === 'number' ? targetDay : 0;

        const [dayRes, scoreboardDayRes, leagueRes] = await Promise.allSettled([
          streamingApiService.getMatchesForDay(manual ? dayOffsetForScoreboard : 0, {
            autoAdvance: !manual && lowerCat === 'all',
            forceRefresh: force,
            leagueKey: lowerCat === 'all' ? undefined : lowerCat,
          }),
          sportsApiService
            .getScoreboardMatchesForDate(
              dayOffsetForScoreboard,
              lowerCat === 'all' ? undefined : lowerCat,
              false,
              force
            )
            .then(items =>
              (items || [])
                .filter(m => isValidFixture(m) && !hasMatchEnded(m) && m.status !== 'FT')
                .map(m => streamingApiService.convertLiveMatchToMatchup(m))
                .filter(m => m.status !== 'FT')
            ),
          lowerCat === 'all'
            ? Promise.resolve([] as DiscoverMatchup[])
            : sportsApiService.getCompetitionFixtures(lowerCat, {
                name: headerMeta.title,
                sport: sport || headerMeta.sport,
              }),
        ]);

        const mergedPool = [
          ...(dayRes.status === 'fulfilled' ? dayRes.value.matches : []),
          ...streamingApiService.getCachedLiveMatches(),
          ...streamingApiService.getCachedUpcomingMatches(),
        ]
          .filter(m => isValidFixture(m) && !hasMatchEnded(m) && m.status !== 'FT')
          .map(m => streamingApiService.convertLiveMatchToMatchup(m))
          .filter(m => m.status !== 'FT');

        const sbDayList = scoreboardDayRes.status === 'fulfilled' ? scoreboardDayRes.value : [];
        const fullCatalog = deduplicateMatchups([...sbDayList, ...mergedPool]);
        setCatalogMatches(fullCatalog);

        const nextLeagueFixtures =
          leagueRes.status === 'fulfilled' && Array.isArray(leagueRes.value)
            ? leagueRes.value.filter(
                m => isValidFixture(m) && m.status !== 'FT' && !hasMatchEnded(m)
              )
            : leagueFixtures;
        if (leagueRes.status === 'fulfilled' && Array.isArray(leagueRes.value)) {
          setLeagueFixtures(nextLeagueFixtures);
        }

        // Auto-advance from Today (0) when this category has 0 active matches on Day 0
        if (!manual && targetDay === 0) {
          const allCatMatches = deduplicateMatchups([...nextLeagueFixtures, ...fullCatalog]).filter(
            m =>
              isValidFixture(m) &&
              matchesCategoryFilter(m, categoryId) &&
              m.status !== 'FT' &&
              !hasMatchEnded(m)
          );
          const day0Count = allCatMatches.filter(m => isMatchOnEATDayOffset(m, 0)).length;
          if (day0Count === 0) {
            if (lowerCat === 'all' && dayRes.status === 'fulfilled' && dayRes.value.resolvedDayOffset > 0) {
              setSelectedDay(dayRes.value.resolvedDayOffset as DaySelection);
            } else {
              const nextMatchDay = ([1, 2] as const).find(
                d => allCatMatches.some(m => isMatchOnEATDayOffset(m, d))
              );
              if (nextMatchDay) {
                setSelectedDay(nextMatchDay);
              } else if (allCatMatches.length > 0) {
                setSelectedDay('all');
              }
            }
          }
        }
      } catch {
        // Retain current fixtures on transient error
      } finally {
        setIsLoading(false);
      }
    },
    [categoryId, headerMeta.title, headerMeta.sport, sport, selectedDay, isManualDay, leagueFixtures]
  );

  useEffect(() => {
    const unsubscribe = streamingApiService.subscribe((live, upcoming) => {
      const pool = [...(Array.isArray(live) ? live : []), ...(Array.isArray(upcoming) ? upcoming : [])];
      if (pool.length > 0) {
        setCatalogMatches(
          deduplicateMatchups(
            pool
              .filter(m => isValidFixture(m) && !hasMatchEnded(m) && m.status !== 'FT')
              .map(m => streamingApiService.convertLiveMatchToMatchup(m))
              .filter(m => m.status !== 'FT')
          )
        );
      }
    });

    const interactionTask = InteractionManager.runAfterInteractions(() => {
      loadCategoryData(false);
    });

    const interval = setInterval(() => {
      if (AppState.currentState === 'active') {
        loadCategoryData(false);
      }
    }, 25000);

    return () => {
      unsubscribe();
      interactionTask.cancel();
      clearInterval(interval);
    };
  }, [categoryId]); // initial load & poll scoped per category without re-triggering on day auto-advance

  const handleSelectDay = useCallback(
    (day: DaySelection) => {
      setIsManualDay(true);
      setSelectedDay(day);
      if (typeof day === 'number') {
        loadCategoryData(false, day, true);
      }
    },
    [loadCategoryData]
  );

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadCategoryData(true, selectedDay, isManualDay);
    setIsRefreshing(false);
  };

  const categoryAllActive = useMemo(() => {
    const merged = deduplicateMatchups([...leagueFixtures, ...catalogMatches]);
    return sortMatchesWithLiveFirst(
      merged.filter(
        m =>
          isValidFixture(m) &&
          matchesCategoryFilter(m, categoryId) &&
          m.status !== 'FT' &&
          !hasMatchEnded(m)
      )
    );
  }, [catalogMatches, leagueFixtures, categoryId]);

  const categoryPool = useMemo(() => {
    if (selectedDay === 'all') return categoryAllActive;
    return categoryAllActive.filter(m => isMatchOnEATDayOffset(m, selectedDay));
  }, [categoryAllActive, selectedDay]);

  const liveCount = useMemo(
    () => categoryPool.filter(m => m.status === 'LIVE' || Boolean(m.isLive)).length,
    [categoryPool]
  );
  const upcomingCount = useMemo(
    () => categoryPool.filter(m => m.status === 'UPCOMING' && !m.isLive).length,
    [categoryPool]
  );

  const displayedMatches = useMemo(() => {
    if (selectedTab === 'live') {
      return categoryPool.filter(m => m.status === 'LIVE' || Boolean(m.isLive));
    }
    if (selectedTab === 'upcoming') {
      return categoryPool.filter(m => m.status === 'UPCOMING' && !m.isLive);
    }
    return categoryPool;
  }, [categoryPool, selectedTab]);

  const activeDayText = selectedDay === 'all' ? 'All Upcoming' : formatDayPillLabel(selectedDay);

  const renderMatchItem = useCallback(
    ({ item }: { item: DiscoverMatchup }) => (
      <UniversalMatchCard
        match={item}
        layout="grid"
        onPress={() => navigateToMatch(navigate, item)}
      />
    ),
    [navigate]
  );

  const keyExtractor = useCallback((item: DiscoverMatchup) => item.id, []);

  return (
    <View style={styles.root}>
      <SecondaryScreenHeader
        title={headerMeta.title}
        subtitle={`${liveCount} Live · ${upcomingCount} Upcoming · ${activeDayText}`}
        sport={sport || headerMeta.sport}
      />

      {/* ── DAY + STATUS FILTER BARS ── */}
      <View style={styles.filterHeaderGroup}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.dayStrip}
        >
          {DAY_OPTIONS.map(opt => {
            const active = selectedDay === opt;
            const label = opt === 'all' ? 'All Days' : formatDayPillLabel(opt);
            return (
              <TouchableOpacity
                key={`cat-day-${opt}`}
                activeOpacity={0.78}
                style={[styles.dayChip, active && styles.dayChipActive]}
                onPress={() => handleSelectDay(opt)}
              >
                <Text style={[styles.dayChipText, active && styles.dayChipTextActive]}>
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={styles.filterBar}>
          <TouchableOpacity
            activeOpacity={0.78}
            style={[styles.filterChip, selectedTab === 'all' && styles.filterChipActive]}
            onPress={() => setSelectedTab('all')}
          >
            <Tv
              size={13}
              color={selectedTab === 'all' ? '#FFFFFF' : '#A098B5'}
              strokeWidth={2.2}
            />
            <Text style={[styles.filterText, selectedTab === 'all' && styles.filterTextActive]}>
              All ({categoryPool.length})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.78}
            style={[styles.filterChip, selectedTab === 'live' && styles.filterChipActive]}
            onPress={() => setSelectedTab('live')}
          >
            <Radio
              size={13}
              color={selectedTab === 'live' ? '#FFFFFF' : '#EF4444'}
              strokeWidth={2.2}
            />
            <Text style={[styles.filterText, selectedTab === 'live' && styles.filterTextActive]}>
              Live ({liveCount})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.78}
            style={[styles.filterChip, selectedTab === 'upcoming' && styles.filterChipActive]}
            onPress={() => setSelectedTab('upcoming')}
          >
            <Calendar
              size={13}
              color={selectedTab === 'upcoming' ? '#FFFFFF' : '#A098B5'}
              strokeWidth={2.2}
            />
            <Text style={[styles.filterText, selectedTab === 'upcoming' && styles.filterTextActive]}>
              Upcoming ({upcomingCount})
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={displayedMatches}
        keyExtractor={keyExtractor}
        numColumns={2}
        columnWrapperStyle={styles.gridRow}
        contentContainerStyle={styles.flatListContent}
        showsVerticalScrollIndicator={false}
        initialNumToRender={6}
        maxToRenderPerBatch={6}
        windowSize={5}
        removeClippedSubviews={Platform.OS === 'android'}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor="#7952FC"
            colors={['#7952FC']}
          />
        }
        renderItem={renderMatchItem}
        ListEmptyComponent={
          isLoading && categoryAllActive.length === 0 ? (
            <View style={styles.skeletonGrid}>
              <View style={styles.skeletonCol}>
                <MatchCardSkeleton />
                <MatchCardSkeleton />
              </View>
              <View style={styles.skeletonCol}>
                <MatchCardSkeleton />
                <MatchCardSkeleton />
              </View>
            </View>
          ) : (
            <AppEmptyState
              variant="schedule"
              title="No Matches Found"
              subtitle={
                selectedTab === 'live'
                  ? `No ${headerMeta.title} matches are currently in play. Switch to All to see upcoming kickoffs.`
                  : selectedDay !== 'all'
                  ? `No ${headerMeta.title} fixtures scheduled for ${activeDayText}.`
                  : `No upcoming or live ${headerMeta.title} fixtures scheduled right now.`
              }
              actionLabel={
                selectedTab !== 'all'
                  ? 'Show all fixtures'
                  : selectedDay !== 'all'
                  ? 'Show All Days'
                  : undefined
              }
              ActionIcon={RotateCcw}
              onAction={
                selectedTab !== 'all'
                  ? () => setSelectedTab('all')
                  : selectedDay !== 'all'
                  ? () => handleSelectDay('all')
                  : undefined
              }
            />
          )
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  filterHeaderGroup: {
    backgroundColor: '#161224',
    paddingTop: 8,
    paddingBottom: 10,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#241C38',
  },
  dayStrip: {
    paddingHorizontal: 16,
    gap: 8,
  },
  dayChip: {
    height: 28,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: '#1E1730',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayChipActive: {
    backgroundColor: '#7952FC',
    borderColor: '#9171FF',
  },
  dayChipText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#A098B5',
  },
  dayChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  filterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    gap: 8,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: '#251D3A',
    gap: 6,
  },
  filterChipActive: {
    backgroundColor: '#7952FC',
  },
  filterText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#A098B5',
  },
  filterTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  gridRow: {
    paddingHorizontal: 12,
    marginBottom: 8,
    justifyContent: 'space-between',
  },
  flatListContent: {
    paddingTop: 10,
    paddingBottom: 24,
  },
  skeletonGrid: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    gap: 10,
    paddingTop: 10,
  },
  skeletonCol: {
    flex: 1,
    gap: 10,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#ECE9FA',
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 12.5,
    color: '#8E82A8',
    textAlign: 'center',
    lineHeight: 18,
  },
});

export default CategoryMatchesScreen;
