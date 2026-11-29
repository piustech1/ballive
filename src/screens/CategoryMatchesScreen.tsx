import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Platform,
} from 'react-native';
import { Tv, Calendar, Radio } from 'lucide-react-native';
import Colors from '../theme/colors';
import { SecondaryScreenHeader } from '../components/common/SecondaryScreenHeader';
import { UniversalMatchCard } from '../components/common/UniversalMatchCard';
import { MatchCardSkeleton } from '../components/common/SkeletonLoader';
import { DiscoverMatchup } from '../constants/discoverData';
import { useAppNavigation } from '../navigation/NavigationContext';
import { navigateToMatch } from '../navigation/navHelpers';
import { streamingApiService } from '../services/streamingApiService';
import { sportsApiService } from '../services/sportsApiService';
import { deduplicateMatchups, sortMatchesWithLiveFirst } from '../utils/matchStatus';
import { isValidFixture } from '../utils/fixtureValidator';
import { getCategoryHeaderMeta, matchesCategoryFilter } from '../utils/categoryFilter';

type StatusTab = 'all' | 'live' | 'upcoming';

interface CategoryMatchesScreenProps {
  categoryId: string;
  title?: string;
  sport?: string;
}

const SCOREBOARD_CAPABLE_CATS = new Set([
  'pl',
  'ucl',
  'nba',
  'nhl',
  'nfl',
  'laliga',
  'seriea',
  'serie_a',
  'bundesliga',
  'ligue1',
]);

export const CategoryMatchesScreen: React.FC<CategoryMatchesScreenProps> = ({
  categoryId,
  title,
  sport,
}) => {
  const { navigate } = useAppNavigation();
  const headerMeta = useMemo(
    () => getCategoryHeaderMeta(categoryId, title),
    [categoryId, title]
  );

  const [catalogMatches, setCatalogMatches] = useState<DiscoverMatchup[]>(() => {
    const cached = streamingApiService.getCachedLiveMatches();
    if (Array.isArray(cached) && cached.length > 0) {
      return cached
        .filter(isValidFixture)
        .map(m => streamingApiService.convertLiveMatchToMatchup(m));
    }
    return [];
  });
  const [leagueFixtures, setLeagueFixtures] = useState<DiscoverMatchup[]>([]);
  const [isLoading, setIsLoading] = useState(() => catalogMatches.length === 0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedTab, setSelectedTab] = useState<StatusTab>('all');

  const loadCategoryData = useCallback(
    async (force = false) => {
      try {
        const lowerCat = (categoryId || '').toLowerCase();
        const tasks: [Promise<any>, Promise<any>?] = [
          streamingApiService.getLiveMatches(force),
        ];
        if (SCOREBOARD_CAPABLE_CATS.has(lowerCat)) {
          tasks.push(sportsApiService.getScoreboardMatches(lowerCat, false));
        }

        const [liveRes, leagueRes] = await Promise.allSettled(tasks);
        if (liveRes.status === 'fulfilled' && Array.isArray(liveRes.value)) {
          setCatalogMatches(
            liveRes.value
              .filter(isValidFixture)
              .map(m => streamingApiService.convertLiveMatchToMatchup(m))
          );
        }
        if (leagueRes && leagueRes.status === 'fulfilled' && Array.isArray(leagueRes.value)) {
          setLeagueFixtures(
            leagueRes.value
              .filter(isValidFixture)
              .map(m => streamingApiService.convertLiveMatchToMatchup(m))
          );
        }
      } catch {
        // Retain current fixtures on transient error
      } finally {
        setIsLoading(false);
      }
    },
    [categoryId]
  );

  useEffect(() => {
    const unsubscribe = streamingApiService.subscribe(live => {
      if (Array.isArray(live)) {
        setCatalogMatches(
          live.filter(isValidFixture).map(m => streamingApiService.convertLiveMatchToMatchup(m))
        );
      }
    });
    loadCategoryData(false);
    const interval = setInterval(() => loadCategoryData(false), 35000);
    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, [loadCategoryData]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadCategoryData(true);
    setIsRefreshing(false);
  };

  const categoryPool = useMemo(() => {
    const merged = deduplicateMatchups([...catalogMatches, ...leagueFixtures]);
    return sortMatchesWithLiveFirst(
      merged.filter(
        m => isValidFixture(m) && matchesCategoryFilter(m, categoryId) && m.status !== 'FT'
      )
    );
  }, [catalogMatches, leagueFixtures, categoryId]);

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
        subtitle={`${liveCount} Live · ${upcomingCount} Upcoming`}
        sport={sport || headerMeta.sport}
      />

      {/* ── STATUS FILTER CHIPS (All / Live / Upcoming) ── */}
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
          isLoading && categoryPool.length === 0 ? (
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
            <View style={styles.emptyContainer}>
              <Calendar size={36} color="#453866" strokeWidth={1.8} style={{ marginBottom: 12 }} />
              <Text style={styles.emptyTitle}>No Matches Found</Text>
              <Text style={styles.emptySubtitle}>
                {selectedTab === 'live'
                  ? `No ${headerMeta.title} matches are currently in play. Switch to All to see upcoming kickoffs.`
                  : `No upcoming or live ${headerMeta.title} fixtures scheduled right now. Pull down to refresh.`}
              </Text>
            </View>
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
  filterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#161224',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#241C38',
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
    paddingBottom: 110,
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
