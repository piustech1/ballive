import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  Platform,
  useWindowDimensions,
  ListRenderItem,
} from 'react-native';
import { ArrowLeft } from 'lucide-react-native';
import Colors from '../../theme/colors';
import { TVFocusable } from '../components/TVFocusable';
import { TVType, TV_SAFE_MARGIN } from '../theme/tvTheme';
import { UniversalMatchCard } from '../../components/common/UniversalMatchCard';
import { FrostedBottomFade } from '../../components/common/FrostedBottomFade';
import { AppEmptyState } from '../../components/common/AppEmptyState';
import { DiscoverMatchup } from '../../constants/discoverData';
import { getCompetitionBrandAsset } from '../../constants/competitionAssets';
import { useAppNavigationActions } from '../../navigation/NavigationContext';
import { navigateToTVMatch } from '../tvNavHelpers';
import { subscribeTVKey } from '../tvKeyBus';
import { streamingApiService } from '../../services/streamingApiService';
import { sportsApiService, resolveLeagueKey } from '../../services/sportsApiService';
import {
  deduplicateMatchups,
  sortMatchesWithLiveFirst,
  sortUpcomingChronologically,
  hasMatchEnded,
} from '../../utils/matchStatus';
import { isValidFixture } from '../../utils/fixtureValidator';
import { getCategoryHeaderMeta, matchesCategoryFilter } from '../../utils/categoryFilter';

type MatchFilterOption = 'all' | 'live' | 'upcoming' | 'finished';

const FILTER_OPTIONS: Array<{ id: MatchFilterOption; label: string }> = [
  { id: 'all', label: 'All' },
  { id: 'live', label: 'Live' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'finished', label: 'Finished' },
];

function isCompletedPlayedMatch(m: DiscoverMatchup): boolean {
  if (m.status !== 'FT') return false;
  const pt = (m.playTime || '').toUpperCase();
  return !/POSTPON|CANCEL|SUSPEND|ABANDON/.test(pt);
}

interface TVCategoryMatchesScreenProps {
  categoryId: string;
  title?: string;
  sport?: string;
}

const NUM_COLUMNS = 3;
const CARD_GAP = 8;
const ROW_GAP = 18;
const CARD_ASPECT_RATIO = 1.6; // width:height — keeps the branded card art from being cropped flat

/**
 * Same rationale as TVHomeScreen's CategoryTile/HomeMatchCard: a D-pad press re-renders this
 * whole screen, and a fresh onPress/style object per row on every press used to defeat
 * UniversalMatchCard's own React.memo, forcing every visible card in the grid to fully
 * re-render on every keypress instead of just the one or two whose highlight changed.
 */
const GridMatchCard = React.memo(function GridMatchCard({
  item,
  focused,
  cardStyle,
  onSelect,
}: {
  item: DiscoverMatchup;
  focused: boolean;
  cardStyle: { width: number; height: number; margin: number };
  onSelect: (item: DiscoverMatchup) => void;
}) {
  const handlePress = useCallback(() => onSelect(item), [onSelect, item]);
  return (
    <View style={{ width: cardStyle.width }}>
      <UniversalMatchCard
        match={item}
        layout="grid"
        showScoreBadge
        style={cardStyle}
        focusedStyle={styles.cardFocused}
        focused={focused}
        onPress={handlePress}
      />
    </View>
  );
});

export const TVCategoryMatchesScreen: React.FC<TVCategoryMatchesScreenProps> = ({
  categoryId,
  title,
  sport,
}) => {
  const { navigate, goBack } = useAppNavigationActions();
  const { width: windowWidth } = useWindowDimensions();

  const headerMeta = useMemo(() => getCategoryHeaderMeta(categoryId, title), [categoryId, title]);
  const brandAsset = useMemo(
    () => getCompetitionBrandAsset(categoryId, sport || headerMeta.sport),
    [categoryId, sport, headerMeta.sport]
  );

  const headerHeight = 260;

  const [catalogMatches, setCatalogMatches] = useState<DiscoverMatchup[]>(() => {
    const cachedLive = streamingApiService.getCachedLiveMatches();
    if (cachedLive.length > 0) {
      return deduplicateMatchups(
        cachedLive.filter(m => isValidFixture(m)).map(m => streamingApiService.convertLiveMatchToMatchup(m))
      );
    }
    return [];
  });
  const [leagueFixtures, setLeagueFixtures] = useState<DiscoverMatchup[]>([]);
  const [isLoading, setIsLoading] = useState(() =>
    !catalogMatches.some(m => matchesCategoryFilter(m, categoryId))
  );
  const [selectedFilter, setSelectedFilter] = useState<MatchFilterOption>('all');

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
            .getMatchesForDay(0, { autoAdvance: true, forceRefresh: force, leagueKey: resolvedKey })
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
            if (isValidFixture(m) && !map.has(m.id)) map.set(m.id, m);
            return map;
          }, new Map<string, (typeof combinedRaw)[number]>()).values()
        );

        const mergedActivePool = dedupedRaw.map(m => streamingApiService.convertLiveMatchToMatchup(m));
        setCatalogMatches(deduplicateMatchups(mergedActivePool));

        if (fixturesRes.status === 'fulfilled' && Array.isArray(fixturesRes.value)) {
          setLeagueFixtures(fixturesRes.value.filter(m => isValidFixture(m)));
        }
      } catch {
        // Keep whatever is already on screen; the 30s poll will retry.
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
          deduplicateMatchups(pool.filter(isValidFixture).map(m => streamingApiService.convertLiveMatchToMatchup(m)))
        );
      }
    });

    // Fires immediately — no InteractionManager.runAfterInteractions wait,
    // which on this hardware could stall behind unrelated pending animations.
    loadCategoryData(false);

    // Always polls regardless of AppState: a TV app sits on one screen for hours with
    // no phone-style backgrounding, so gating on 'active' risked never refreshing and
    // leaving finished/live matches stuck showing stale status.
    const interval = setInterval(() => {
      loadCategoryData(false);
    }, 20000);

    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, [loadCategoryData]);

  const { allCategoryMatches, liveMatches, upcomingMatches, finishedMatches } = useMemo(() => {
    const merged = deduplicateMatchups([...leagueFixtures, ...catalogMatches]).filter(
      m => isValidFixture(m) && matchesCategoryFilter(m, categoryId)
    );

    const live = merged.filter(m => m.status === 'LIVE' || Boolean(m.isLive));
    const finished = merged
      .filter(isCompletedPlayedMatch)
      .sort((a, b) => (b.kickoffTimestamp || 0) - (a.kickoffTimestamp || 0));
    const upcoming = sortUpcomingChronologically(
      merged.filter(m => m.status === 'UPCOMING' && !m.isLive && !hasMatchEnded(m))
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

  const cardColumnWidth = Math.floor(
    (windowWidth - TV_SAFE_MARGIN * 2 - CARD_GAP * (NUM_COLUMNS - 1)) / NUM_COLUMNS
  );
  const cardHeight = Math.round(cardColumnWidth / CARD_ASPECT_RATIO);
  const rowStride = cardHeight + ROW_GAP;

  // ───────────────────────── JS-driven D-pad virtual focus ─────────────────────────
  // Same rationale as TVHomeScreen: core RN never reports native focus changes back to JS,
  // so this screen owns its own focus model instead — a "top" row (back button + 4 filter
  // pills, 5 items) and a "grid" section (true 2D: left/right move within a row, up/down
  // jump a full row, clamped so they never wrap into the wrong row).
  const TOP_COUNT = 1 + FILTER_OPTIONS.length;
  const [section, setSection] = useState<'top' | 'grid'>('top');
  const [itemIdx, setItemIdx] = useState(0);

  const sectionRef = useRef(section);
  sectionRef.current = section;
  const itemIdxRef = useRef(itemIdx);
  itemIdxRef.current = itemIdx;
  const gridCountRef = useRef(displayedMatches.length);
  gridCountRef.current = displayedMatches.length;
  const displayedMatchesRef = useRef(displayedMatches);
  displayedMatchesRef.current = displayedMatches;

  const gridListRef = useRef<FlatList>(null);

  const performSelectRef = useRef<() => void>(() => {});
  performSelectRef.current = () => {
    if (sectionRef.current === 'top') {
      if (itemIdxRef.current === 0) {
        goBack();
      } else {
        const opt = FILTER_OPTIONS[itemIdxRef.current - 1];
        if (opt) setSelectedFilter(opt.id);
      }
    } else {
      const match = displayedMatchesRef.current[itemIdxRef.current];
      if (match) navigateToTVMatch(navigate, match);
    }
  };

  useEffect(() => {
    const unsubscribe = subscribeTVKey(e => {
      if (e.type === 'select') {
        performSelectRef.current();
        return;
      }
      const { direction } = e;
      if (sectionRef.current === 'top') {
        if (direction === 'left' || direction === 'right') {
          setItemIdx(prev => Math.max(0, Math.min(TOP_COUNT - 1, prev + (direction === 'right' ? 1 : -1))));
        } else if (direction === 'down' && gridCountRef.current > 0) {
          setSection('grid');
          setItemIdx(0);
        }
        return;
      }
      // section === 'grid'
      const count = gridCountRef.current;
      if (direction === 'left' || direction === 'right') {
        const row = Math.floor(itemIdxRef.current / NUM_COLUMNS);
        const next = itemIdxRef.current + (direction === 'right' ? 1 : -1);
        if (Math.floor(next / NUM_COLUMNS) === row && next >= 0 && next < count) {
          setItemIdx(next);
        }
      } else if (direction === 'down') {
        const next = itemIdxRef.current + NUM_COLUMNS;
        if (next < count) setItemIdx(next);
      } else if (direction === 'up') {
        const next = itemIdxRef.current - NUM_COLUMNS;
        if (next >= 0) {
          setItemIdx(next);
        } else {
          setSection('top');
          setItemIdx(1);
        }
      }
    });
    return unsubscribe;
  }, [TOP_COUNT]);

  // Keep itemIdx valid whenever the filtered match count changes under it.
  useEffect(() => {
    if (section === 'grid' && displayedMatches.length === 0) {
      setSection('top');
      setItemIdx(1);
    } else if (section === 'grid' && itemIdx >= displayedMatches.length) {
      setItemIdx(Math.max(0, displayedMatches.length - 1));
    }
  }, [displayedMatches.length, section, itemIdx]);

  useEffect(() => {
    if (section === 'grid') {
      gridListRef.current?.scrollToIndex({ index: itemIdx, animated: true, viewPosition: 0.3 });
    }
  }, [section, itemIdx]);

  const cardStyle = useMemo(
    () => ({ width: cardColumnWidth, height: cardHeight, margin: 0 }),
    [cardColumnWidth, cardHeight]
  );
  const handleSelectMatch = useCallback((item: DiscoverMatchup) => navigateToTVMatch(navigate, item), [navigate]);
  const renderMatchItem: ListRenderItem<DiscoverMatchup> = useCallback(
    ({ item, index }) => (
      <GridMatchCard
        item={item}
        focused={section === 'grid' && itemIdx === index}
        cardStyle={cardStyle}
        onSelect={handleSelectMatch}
      />
    ),
    [handleSelectMatch, cardStyle, section, itemIdx]
  );

  const keyExtractor = useCallback((item: DiscoverMatchup) => item.id, []);
  const getItemLayout = useCallback(
    (_: ArrayLike<DiscoverMatchup> | null | undefined, index: number) => {
      const row = Math.floor(index / NUM_COLUMNS);
      return { length: rowStride, offset: rowStride * row, index };
    },
    [rowStride]
  );

  return (
    <View style={styles.root}>
      <View style={[styles.header, { height: headerHeight }, brandAsset.surfaceColor ? { backgroundColor: brandAsset.surfaceColor } : null]}>
        {brandAsset.cover ? (
          <Image
            source={brandAsset.cover}
            style={{ width: windowWidth, height: headerHeight }}
            resizeMode={brandAsset.headerResizeMode === 'contain' ? 'contain' : 'cover'}
            resizeMethod="resize"
            fadeDuration={0}
          />
        ) : brandAsset.logo ? (
          <View style={styles.logoWrap}>
            <Image source={brandAsset.logo} style={styles.logoImage} resizeMode="contain" resizeMethod="resize" fadeDuration={0} />
          </View>
        ) : null}
        <FrostedBottomFade fadeFraction={0.52} destinationColor={Colors.background} strength="standard" />

        <View style={styles.topRow}>
          <TVFocusable
            style={styles.backBtn}
            focusedStyle={styles.backBtnFocused}
            focused={section === 'top' && itemIdx === 0}
            onPress={() => goBack()}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={22} color="#FFFFFF" strokeWidth={2.4} />
          </TVFocusable>

          <View style={styles.filterRow}>
            {FILTER_OPTIONS.map((opt, optIndex) => (
              <TVFocusable
                key={opt.id}
                style={[styles.filterPill, selectedFilter === opt.id && styles.filterPillActive]}
                focusedStyle={styles.filterPillFocused}
                focused={section === 'top' && itemIdx === optIndex + 1}
                onPress={() => setSelectedFilter(opt.id)}
                accessibilityRole="button"
                accessibilityLabel={`Filter: ${opt.label}`}
              >
                <Text style={[styles.filterPillText, selectedFilter === opt.id && styles.filterPillTextActive]}>
                  {opt.label}
                </Text>
              </TVFocusable>
            ))}
          </View>
        </View>

        <View style={styles.identityWrap}>
          <Text style={styles.title} numberOfLines={1}>{headerMeta.title}</Text>
          <Text style={styles.subtitle}>
            {displayedMatches.length} {selectedFilter === 'all' ? 'Matches' : FILTER_OPTIONS.find(f => f.id === selectedFilter)?.label}
          </Text>
        </View>
      </View>

      {isLoading && displayedMatches.length === 0 ? (
        <View style={styles.loadingWrap}>
          <Text style={styles.loadingText}>Loading matches…</Text>
        </View>
      ) : displayedMatches.length === 0 ? (
        <View style={styles.emptyWrap}>
          <AppEmptyState
            variant="matches"
            title="No matches here yet"
            subtitle="Check back soon — this competition has nothing scheduled right now."
          />
        </View>
      ) : (
        <FlatList
          ref={gridListRef}
          data={displayedMatches}
          keyExtractor={keyExtractor}
          renderItem={renderMatchItem}
          numColumns={NUM_COLUMNS}
          columnWrapperStyle={styles.gridRow}
          contentContainerStyle={styles.gridContent}
          showsVerticalScrollIndicator={false}
          initialNumToRender={NUM_COLUMNS * 3}
          maxToRenderPerBatch={NUM_COLUMNS * 2}
          windowSize={5}
          removeClippedSubviews={Platform.OS === 'android'}
          getItemLayout={getItemLayout}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  cardFocused: {
    borderWidth: 3,
    borderColor: Colors.categoryPremierLeague,
    borderRadius: 18,
  },
  header: {
    width: '100%',
    overflow: 'hidden',
  },
  logoWrap: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoImage: {
    width: 220,
    height: 140,
  },
  topRow: {
    position: 'absolute',
    top: 28,
    left: TV_SAFE_MARGIN,
    right: TV_SAFE_MARGIN,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(16,13,26,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnFocused: {
    borderRadius: 24,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 10,
  },
  filterPill: {
    paddingHorizontal: 18,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(16,13,26,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterPillActive: {
    backgroundColor: Colors.categoryPremierLeague,
  },
  filterPillFocused: {
    borderRadius: 20,
    // The active filter pill is already solid purple — a same-color focus border would be
    // invisible against its own fill, so this overrides it to a white ring instead.
    borderColor: '#FFFFFF',
  },
  filterPillText: {
    fontSize: TVType.bodySmall,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.8)',
  },
  filterPillTextActive: {
    color: '#FFFFFF',
  },
  identityWrap: {
    position: 'absolute',
    left: TV_SAFE_MARGIN,
    bottom: 24,
  },
  title: {
    fontSize: TVType.title,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: TVType.bodySmall,
    color: 'rgba(255,255,255,0.72)',
    fontWeight: '600',
  },
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: TVType.body,
    color: 'rgba(255,255,255,0.6)',
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: TV_SAFE_MARGIN,
  },
  gridRow: {
    gap: CARD_GAP,
    paddingHorizontal: TV_SAFE_MARGIN,
  },
  gridContent: {
    paddingTop: 24,
    paddingBottom: 48,
    gap: ROW_GAP,
  },
});

export default TVCategoryMatchesScreen;
