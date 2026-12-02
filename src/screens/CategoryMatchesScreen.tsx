import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Modal,
  TouchableWithoutFeedback,
  Image,
  Platform,
  AppState,
  InteractionManager,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, ChevronDown, Check, RotateCcw } from 'lucide-react-native';
import Colors from '../theme/colors';
import { FrostedBottomFade } from '../components/common/FrostedBottomFade';
import { UniversalMatchCard } from '../components/common/UniversalMatchCard';
import {
  MatchCardSkeleton,
  SkeletonPulseGroup,
} from '../components/common/SkeletonLoader';
import { AppEmptyState } from '../components/common/AppEmptyState';
import { DiscoverMatchup } from '../constants/discoverData';
import { getCompetitionBrandAsset } from '../constants/competitionAssets';
import { useAppNavigationActions } from '../navigation/NavigationContext';
import { navigateToMatch } from '../navigation/navHelpers';
import { streamingApiService } from '../services/streamingApiService';
import { sportsApiService, resolveLeagueKey } from '../services/sportsApiService';
import {
  deduplicateMatchups,
  sortMatchesWithLiveFirst,
  sortUpcomingChronologically,
  hasMatchEnded,
} from '../utils/matchStatus';
import { isValidFixture } from '../utils/fixtureValidator';
import { getCategoryHeaderMeta, matchesCategoryFilter } from '../utils/categoryFilter';

type MatchFilterOption = 'all' | 'live' | 'upcoming' | 'finished';

interface FilterItem {
  id: MatchFilterOption;
  label: string;
}

const FILTER_OPTIONS: FilterItem[] = [
  { id: 'all', label: 'All Matches' },
  { id: 'live', label: 'Live' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'finished', label: 'Finished' },
];

const FILTER_LABELS: Record<MatchFilterOption, string> = {
  all: 'All Matches',
  live: 'Live',
  upcoming: 'Upcoming',
  finished: 'Finished',
};

function isCompletedPlayedMatch(m: DiscoverMatchup): boolean {
  if (m.status !== 'FT') return false;
  const pt = (m.playTime || '').toUpperCase();
  return !/POSTPON|CANCEL|SUSPEND|ABANDON/.test(pt);
}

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
  const { navigate, goBack } = useAppNavigationActions();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();

  const headerMeta = useMemo(
    () => getCategoryHeaderMeta(categoryId, title),
    [categoryId, title]
  );
  const brandAsset = useMemo(
    () => getCompetitionBrandAsset(categoryId, sport || headerMeta.sport),
    [categoryId, sport, headerMeta.sport]
  );

  const safeTop = Math.max(insets.top, 12);
  const heroWidth = Math.max(windowWidth, 320);
  const isContainHeader = brandAsset.headerResizeMode === 'contain';
  const baseRatioHeight = Math.round(heroWidth / (isContainHeader ? 1.56 : 1.72));
  const heroHeight = isContainHeader
    ? Math.min(276, Math.max(222, baseRatioHeight))
    : Math.min(264, Math.max(216, baseRatioHeight));

  const [catalogMatches, setCatalogMatches] = useState<DiscoverMatchup[]>(() => {
    const cachedLive = streamingApiService.getCachedLiveMatches();
    if (cachedLive.length > 0) {
      return deduplicateMatchups(
        cachedLive
          .filter(m => isValidFixture(m))
          .map(m => streamingApiService.convertLiveMatchToMatchup(m))
      );
    }
    return [];
  });
  const [leagueFixtures, setLeagueFixtures] = useState<DiscoverMatchup[]>([]);
  const [isLoading, setIsLoading] = useState(() =>
    !catalogMatches.some(m => matchesCategoryFilter(m, categoryId))
  );
  const [hasLoadError, setHasLoadError] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<MatchFilterOption>('all');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const loadCategoryData = useCallback(
    async (force = false) => {
      try {
        const lowerCat = (categoryId || 'all').toLowerCase().trim();
        const resolvedKey = lowerCat === 'all' ? 'all' : resolveLeagueKey(lowerCat) || lowerCat;

        const [liveCatalogRes, fixturesRes] = await Promise.allSettled([
          streamingApiService.getLiveMatches(force),
          resolvedKey === 'all'
            ? sportsApiService.getRecentFinishedFixtures(force)
            : sportsApiService.getCompetitionFixtures(resolvedKey, {
                name: headerMeta.title,
                sport: sport || headerMeta.sport,
                forceRefresh: force,
              }),
        ]);

        let extraDayMatches: Awaited<ReturnType<typeof streamingApiService.getLiveMatches>> = [];
        if (resolvedKey !== 'all') {
          const day0Res = await streamingApiService
            .getMatchesForDay(0, {
              autoAdvance: true,
              forceRefresh: force,
              leagueKey: resolvedKey,
            })
            .catch(() => null);
          if (day0Res?.matches?.length) {
            extraDayMatches = day0Res.matches;
          }
        }

        const cachedPool = streamingApiService.getCachedLiveMatches();
        const combinedRaw = [
          ...(liveCatalogRes.status === 'fulfilled' ? liveCatalogRes.value : []),
          ...extraDayMatches,
          ...cachedPool,
        ];

        const dedupedRaw = Array.from(
          combinedRaw.reduce((map, m) => {
            if (isValidFixture(m) && !map.has(m.id)) {
              map.set(m.id, m);
            }
            return map;
          }, new Map<string, (typeof combinedRaw)[number]>()).values()
        );

        const mergedActivePool = dedupedRaw.map(m =>
          streamingApiService.convertLiveMatchToMatchup(m)
        );

        setHasLoadError(false);
        setCatalogMatches(deduplicateMatchups(mergedActivePool));

        if (fixturesRes.status === 'fulfilled' && Array.isArray(fixturesRes.value)) {
          setLeagueFixtures(fixturesRes.value.filter(m => isValidFixture(m)));
        }
      } catch {
        setHasLoadError(true);
      } finally {
        setIsLoading(false);
      }
    },
    [categoryId, headerMeta.title, headerMeta.sport, sport]
  );

  useEffect(() => {
    const unsubscribe = streamingApiService.subscribe(live => {
      const pool = Array.isArray(live) ? live : [];
      if (pool.length > 0) {
        setCatalogMatches(
          deduplicateMatchups(
            pool.filter(isValidFixture).map(m => streamingApiService.convertLiveMatchToMatchup(m))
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
    }, 30000);

    return () => {
      unsubscribe();
      interactionTask.cancel();
      clearInterval(interval);
    };
  }, [loadCategoryData]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadCategoryData(true);
    setIsRefreshing(false);
  };

  const { allCategoryMatches, liveMatches, upcomingMatches, finishedMatches } = useMemo(() => {
    const merged = deduplicateMatchups([...leagueFixtures, ...catalogMatches]).filter(
      m => isValidFixture(m) && matchesCategoryFilter(m, categoryId)
    );

    const live = merged.filter(m => m.status === 'LIVE' || Boolean(m.isLive));
    const finished = merged
      .filter(isCompletedPlayedMatch)
      .sort((a, b) => (b.kickoffTimestamp || 0) - (a.kickoffTimestamp || 0));
    const upcoming = sortUpcomingChronologically(
      merged.filter(
        m => m.status === 'UPCOMING' && !m.isLive && !hasMatchEnded(m)
      )
    );

    return {
      allCategoryMatches: sortMatchesWithLiveFirst([...live, ...upcoming, ...finished]),
      liveMatches: live,
      upcomingMatches: upcoming,
      finishedMatches: finished,
    };
  }, [leagueFixtures, catalogMatches, categoryId]);

  const displayedMatches = useMemo(() => {
    if (selectedFilter === 'live') return liveMatches;
    if (selectedFilter === 'upcoming') return upcomingMatches;
    if (selectedFilter === 'finished') return finishedMatches;
    return allCategoryMatches;
  }, [selectedFilter, allCategoryMatches, liveMatches, upcomingMatches, finishedMatches]);

  const headerSubtitleText = useMemo(() => {
    const parts: string[] = [];
    if (liveMatches.length > 0) parts.push(`${liveMatches.length} Live`);
    parts.push(`${upcomingMatches.length} Upcoming`);
    if (finishedMatches.length > 0) parts.push(`${finishedMatches.length} Finished`);
    return parts.join(' · ');
  }, [liveMatches.length, upcomingMatches.length, finishedMatches.length]);

  const renderMatchItem = useCallback(
    ({ item }: { item: DiscoverMatchup }) => (
      <UniversalMatchCard
        match={item}
        layout="grid"
        showScoreBadge={true}
        onPress={() => navigateToMatch(navigate, item)}
      />
    ),
    [navigate]
  );

  const keyExtractor = useCallback((item: DiscoverMatchup) => item.id, []);

  const heroMode = brandAsset.headerResizeMode || 'cover';
  const heroSurfaceBg = brandAsset.surfaceColor || '#131320';
  const containTop = Math.round(safeTop * 0.25);
  const containHeight = Math.max(168, heroHeight - containTop);
  const containedWidth = Math.min(
    heroWidth,
    Math.round(containHeight * (brandAsset.aspectRatio || 1.34))
  );
  const containSideMargin = Math.max(0, Math.floor((heroWidth - containedWidth) / 2));
  const coverTopHeight = Math.max(
    heroHeight,
    Math.round(heroWidth / (brandAsset.aspectRatio || 1.33))
  );

  return (
    <View style={styles.root}>
      {/* ── EDGE-TO-EDGE COMPETITION BRAND HEADER WITH INTEGRATED FILTER DROPDOWN ── */}
      <View
        style={[
          styles.heroHeader,
          { height: heroHeight },
          brandAsset.surfaceColor ? { backgroundColor: brandAsset.surfaceColor } : null,
        ]}
      >
        {brandAsset.cover ? (
          heroMode === 'contain' ? (
            <>
              <Image
                source={brandAsset.cover}
                style={{
                  position: 'absolute',
                  top: containTop,
                  left: 0,
                  width: heroWidth,
                  height: containHeight,
                }}
                resizeMode="contain"
                resizeMethod="resize"
                fadeDuration={0}
              />
              {containSideMargin >= 6 && (brandAsset.aspectRatio || 1.78) < 1.6 ? (
                <>
                  <LinearGradient
                    colors={[heroSurfaceBg, 'transparent']}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={{
                      position: 'absolute',
                      top: 0,
                      bottom: 0,
                      left: containSideMargin,
                      width: 28,
                    }}
                    pointerEvents="none"
                  />
                  <LinearGradient
                    colors={['transparent', heroSurfaceBg]}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={{
                      position: 'absolute',
                      top: 0,
                      bottom: 0,
                      right: containSideMargin,
                      width: 28,
                    }}
                    pointerEvents="none"
                  />
                </>
              ) : null}
            </>
          ) : (
            <Image
              source={brandAsset.cover}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: heroWidth,
                height: heroMode === 'coverTop' ? coverTopHeight : heroHeight,
              }}
              resizeMode="cover"
              resizeMethod="resize"
              fadeDuration={0}
            />
          )
        ) : brandAsset.logo ? (
          <View
            style={[
              styles.logoOnlyCanvas,
              { paddingTop: safeTop + 26, paddingBottom: 48 },
            ]}
          >
            <Image
              source={brandAsset.logo}
              style={styles.logoOnlyImage}
              resizeMode="contain"
              resizeMethod="resize"
              fadeDuration={0}
            />
          </View>
        ) : null}

        {/* Light top contrast feather behind transparent status bar & floating header controls */}
        <LinearGradient
          colors={['rgba(14, 13, 20, 0.56)', 'rgba(14, 13, 20, 0.14)', 'transparent']}
          locations={[0, 0.48, 1]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={styles.topScrimGradient}
          pointerEvents="none"
        />

        {/* Single smooth frosted bottom transition into page background */}
        <FrostedBottomFade
          fadeFraction={0.48}
          destinationColor={Colors.background || '#0E0D14'}
          strength="standard"
        />

        {/* Floating Top Navigation Bar: Back (Left) + Glassmorphic Filter Dropdown (Right) */}
        <View style={[styles.topNavRow, { top: safeTop + 6 }]} pointerEvents="box-none">
          <TouchableOpacity
            activeOpacity={0.78}
            style={styles.navIconBtn}
            onPress={() => goBack()}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={19} color="#FFFFFF" strokeWidth={2.4} />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.82}
            style={styles.filterDropdownBtn}
            onPress={() => setIsDropdownOpen(prev => !prev)}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            accessibilityRole="button"
            accessibilityLabel={`Filter matches: ${FILTER_LABELS[selectedFilter]}`}
          >
            {selectedFilter === 'live' && <View style={styles.liveDot} />}
            <Text style={styles.filterDropdownLabel} numberOfLines={1}>
              {FILTER_LABELS[selectedFilter]}
            </Text>
            <ChevronDown size={14} color="#FFFFFF" strokeWidth={2.4} />
          </TouchableOpacity>
        </View>

        {/* Competition Identity anchored cleanly inside bottom frosted transition */}
        <View style={styles.heroIdentityWrap} pointerEvents="none">
          <Text style={styles.heroTitle} numberOfLines={1}>
            {headerMeta.title}
          </Text>
          <Text style={styles.heroSubtitle} numberOfLines={1}>
            {headerSubtitleText}
          </Text>
        </View>
      </View>

      {/* ── ANCHORED HEADER FILTER DROPDOWN MENU ── */}
      <Modal
        visible={isDropdownOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsDropdownOpen(false)}
        statusBarTranslucent
      >
        <TouchableWithoutFeedback onPress={() => setIsDropdownOpen(false)}>
          <View style={[styles.modalBackdrop, { paddingTop: safeTop + 48 }]}>
            <TouchableWithoutFeedback onPress={e => e.stopPropagation()}>
              <View style={styles.dropdownMenu}>
                {FILTER_OPTIONS.map(opt => {
                  const isSelected = selectedFilter === opt.id;
                  const count =
                    opt.id === 'all'
                      ? allCategoryMatches.length
                      : opt.id === 'live'
                      ? liveMatches.length
                      : opt.id === 'upcoming'
                      ? upcomingMatches.length
                      : finishedMatches.length;

                  return (
                    <TouchableOpacity
                      key={opt.id}
                      activeOpacity={0.78}
                      style={[
                        styles.dropdownItem,
                        isSelected && styles.dropdownItemActive,
                      ]}
                      onPress={() => {
                        setSelectedFilter(opt.id);
                        setIsDropdownOpen(false);
                      }}
                    >
                      <View style={styles.dropdownItemLeft}>
                        {opt.id === 'live' && <View style={styles.liveDot} />}
                        <Text
                          style={[
                            styles.dropdownItemText,
                            isSelected && styles.dropdownItemTextActive,
                          ]}
                        >
                          {opt.label}
                        </Text>
                        <Text style={styles.dropdownItemCount}>{count}</Text>
                      </View>
                      {isSelected && (
                        <Check size={15} color="#7952FC" strokeWidth={2.6} />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* ── MATCHES GRID BELOW COMPETITION HEADER (Zero date pills or extra chip bars) ── */}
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
          isLoading && allCategoryMatches.length === 0 ? (
            <SkeletonPulseGroup>
              <View style={styles.skeletonGrid}>
                <View style={styles.skeletonCol}>
                  <MatchCardSkeleton variant="grid" />
                  <MatchCardSkeleton variant="grid" />
                </View>
                <View style={styles.skeletonCol}>
                  <MatchCardSkeleton variant="grid" />
                  <MatchCardSkeleton variant="grid" />
                </View>
              </View>
            </SkeletonPulseGroup>
          ) : hasLoadError && allCategoryMatches.length === 0 ? (
            <AppEmptyState
              variant="schedule"
              title="Unable to Load Matches"
              subtitle={`We couldn't fetch ${headerMeta.title} fixtures right now.`}
              actionLabel="Retry"
              ActionIcon={RotateCcw}
              onAction={() => {
                setIsLoading(true);
                loadCategoryData(true);
              }}
            />
          ) : (
            <AppEmptyState
              variant="schedule"
              title="No Matches Found"
              subtitle={
                selectedFilter === 'live'
                  ? `No ${headerMeta.title} matches are currently live.`
                  : selectedFilter === 'upcoming'
                  ? `No upcoming ${headerMeta.title} fixtures are currently scheduled.`
                  : selectedFilter === 'finished'
                  ? `No recent completed ${headerMeta.title} results are available.`
                  : `No ${headerMeta.title} fixtures are currently available.`
              }
              actionLabel={selectedFilter !== 'all' ? 'Show All Matches' : undefined}
              ActionIcon={RotateCcw}
              onAction={selectedFilter !== 'all' ? () => setSelectedFilter('all') : undefined}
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
  heroHeader: {
    width: '100%',
    backgroundColor: '#161224',
    position: 'relative',
    overflow: 'hidden',
  },
  logoOnlyCanvas: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#1A152C',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoOnlyImage: {
    width: '48%',
    height: '62%',
  },
  topScrimGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '38%',
    zIndex: 2,
  },
  topNavRow: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 25,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(18, 14, 32, 0.58)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterDropdownBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 36,
    paddingHorizontal: 13,
    borderRadius: 18,
    backgroundColor: 'rgba(18, 14, 32, 0.62)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.18)',
    gap: 6,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#EF4444',
  },
  filterDropdownLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.1,
  },
  heroIdentityWrap: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 12,
    zIndex: 14,
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
    textShadowColor: 'rgba(0, 0, 0, 0.72)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 5,
  },
  heroSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: '#DCD6F0',
    marginTop: 2,
    textShadowColor: 'rgba(0, 0, 0, 0.68)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(6, 5, 12, 0.45)',
    alignItems: 'flex-end',
    paddingRight: 16,
  },
  dropdownMenu: {
    width: 196,
    backgroundColor: '#161224',
    borderRadius: 14,
    padding: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 10,
  },
  dropdownItemActive: {
    backgroundColor: '#231C3A',
  },
  dropdownItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  dropdownItemText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#B5AECB',
  },
  dropdownItemTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  dropdownItemCount: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#7E7697',
  },
  gridRow: {
    paddingHorizontal: 12,
    marginBottom: 8,
    justifyContent: 'space-between',
  },
  flatListContent: {
    paddingTop: 8,
    paddingBottom: 24,
  },
  skeletonGrid: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    gap: 10,
    paddingTop: 8,
  },
  skeletonCol: {
    flex: 1,
    gap: 10,
  },
});

export default CategoryMatchesScreen;
