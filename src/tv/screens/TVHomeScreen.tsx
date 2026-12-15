import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  ListRenderItem,
  Image,
  Platform,
  useWindowDimensions,
} from 'react-native';
import { ChevronRight } from 'lucide-react-native';
import { BlurView } from 'expo-blur';
import { CompetitionBrandAsset } from '../../constants/competitionAssets';
import { TVFrostedHeader } from '../components/TVFrostedHeader';
import { TVGlassNav, NAV_ITEMS } from '../components/TVGlassNav';
import { TVFocusable } from '../components/TVFocusable';
import { TVMatchOfTheDayBento, TVMatchOfTheDayBentoHandle } from '../components/TVMatchOfTheDayBento';
import { TVType, TVGlass } from '../theme/tvTheme';
import Colors from '../../theme/colors';
import { TabDestination } from '../../components/navigation/BottomNavigation';
import { UniversalMatchCard } from '../../components/common/UniversalMatchCard';
import { COMPETITION_BRAND_ASSETS } from '../../constants/competitionAssets';
import { LiveMatch } from '../../constants/mockData';
import { useAppNavigationActions } from '../../navigation/NavigationContext';
import { navigateToTVMatch } from '../tvNavHelpers';
import { subscribeTVKey } from '../tvKeyBus';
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

type SectionId = 'nav' | 'categories' | 'motd' | 'matches';

/**
 * Every D-pad press re-renders TVHomeScreen (the section/item state lives there), which used
 * to recreate `renderCatItem`/`renderMatchItem` — and with them, a brand-new `onPress` closure
 * for every row on every single keypress. Even though UniversalMatchCard is wrapped in
 * React.memo, a fresh onPress reference each time defeated that memo and forced every visible
 * card (artwork resolution effects, image loads, the lot) to fully re-render on every press —
 * not just the one or two tiles whose highlight actually changed. That's what read as the
 * remote "freezing" under rapid input: the JS thread falling behind a growing backlog of
 * full-list re-renders. Extracting each row into its own memoized component with a `useCallback`
 * onPress (stable as long as the item's own id doesn't change) means React.memo can actually
 * bail out for every row except the ones whose `focused` prop changed.
 */
const CategoryTile = React.memo(function CategoryTile({
  cat,
  focused,
  onSelect,
}: {
  cat: CompetitionBrandAsset;
  focused: boolean;
  onSelect: (categoryId: string) => void;
}) {
  const handlePress = useCallback(() => onSelect(cat.id), [onSelect, cat.id]);
  return (
    <TVFocusable
      style={[styles.catTile, cat.surfaceColor ? { backgroundColor: cat.surfaceColor } : null]}
      focusedStyle={styles.catTileFocused}
      focused={focused}
      onPress={handlePress}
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
});

const HomeMatchCard = React.memo(function HomeMatchCard({
  match,
  focused,
  onSelect,
}: {
  match: LiveMatch;
  focused: boolean;
  onSelect: (match: LiveMatch) => void;
}) {
  const handlePress = useCallback(() => onSelect(match), [onSelect, match]);
  return (
    <UniversalMatchCard
      match={match}
      layout="carousel"
      focusable={false}
      style={styles.matchCard}
      focusedStyle={styles.cardFocused}
      focused={focused}
      onPress={handlePress}
    />
  );
});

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

  // Always polls regardless of AppState: a TV app sits on one screen for hours with no
  // phone-style backgrounding, so gating this on 'active' risked a finished/live match
  // (Match of the Day included) never refreshing and getting stuck showing stale status.
  useEffect(() => {
    loadRealMatches(false);
    const timer = setInterval(() => {
      loadRealMatches(false);
    }, 20000);
    return () => clearInterval(timer);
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

  // Routes to the same TV-native category grid used for the "All" tile, not the old mobile
  // bridge screen (AllLiveStreamsScreen) — that screen has no D-pad support at all, which is
  // exactly why "See All" felt dead on the remote.
  const handleViewAllLiveStreams = useCallback(() => {
    navigate({ name: 'CategoryMatches', params: { categoryId: 'all', title: 'All Matches' } });
  }, [navigate]);

  const handleMotdSelect = useCallback(() => {
    if (motdMatch) navigateToTVMatch(navigate, motdMatch);
  }, [navigate, motdMatch]);

  // Full list, matching mobile — no arbitrary cutoff.
  const categories = COMPETITION_BRAND_ASSETS;

  // ───────────────────────── JS-driven D-pad virtual focus ─────────────────────────
  // Core React Native's Android view layer only supports claiming focus (hasTVPreferredFocus,
  // nextFocus*) — it never reports native focus changes back to JS (confirmed by reading
  // ReactViewManager.java: no OnFocusChangeListener is ever attached). That means Pressable's
  // onFocus/onBlur never fire for D-pad-driven movement, so nothing can visually react to it.
  // This screen instead owns an explicit section/item model and drives every highlight from
  // that JS state, fed by the raw hardware key stream (tvKeyBus, via MainActivity.kt).
  const sections = useMemo(() => {
    const list: Array<{ id: SectionId; count: number }> = [
      { id: 'nav', count: NAV_ITEMS.length },
      { id: 'categories', count: categories.length },
    ];
    if (motdMatch) list.push({ id: 'motd', count: 2 });
    list.push({ id: 'matches', count: upcomingRow.length + 1 }); // +1 for the "See All" tile
    return list;
  }, [categories.length, motdMatch, upcomingRow.length]);

  const [sectionIdx, setSectionIdx] = useState(0);
  const [itemIdx, setItemIdx] = useState(0);

  const sectionsRef = useRef(sections);
  const sectionIdxRef = useRef(sectionIdx);
  sectionIdxRef.current = sectionIdx;
  const itemIdxRef = useRef(itemIdx);
  itemIdxRef.current = itemIdx;

  // Live data (the 20s poll) can add/remove the "motd" section at any moment — e.g. the
  // featured match finishes and motdMatch goes null while it's focused. A raw numeric
  // sectionIdx would then silently point at a DIFFERENT section once the list reshapes
  // (matches shifts from index 3 to 2). Re-anchor by section id instead of trusting the index.
  useEffect(() => {
    const prevId = sectionsRef.current[sectionIdxRef.current]?.id;
    sectionsRef.current = sections;
    if (!prevId) return;
    const newIdx = sections.findIndex(s => s.id === prevId);
    if (newIdx === -1) {
      setSectionIdx(0);
      setItemIdx(0);
    } else if (newIdx !== sectionIdxRef.current) {
      setSectionIdx(newIdx);
      setItemIdx(prev => Math.max(0, Math.min(sections[newIdx].count - 1, prev)));
    }
  }, [sections]);

  const catListRef = useRef<FlatList>(null);
  const matchListRef = useRef<FlatList>(null);
  const motdRef = useRef<TVMatchOfTheDayBentoHandle>(null);
  const scrollViewRef = useRef<ScrollView>(null);
  const sectionYRef = useRef<Partial<Record<SectionId, number>>>({});

  const performSelectRef = useRef<() => void>(() => {});
  performSelectRef.current = () => {
    const section = sectionsRef.current[sectionIdxRef.current];
    if (!section) return;
    const idx = itemIdxRef.current;
    if (section.id === 'nav') {
      onSelectTab(NAV_ITEMS[idx].key);
    } else if (section.id === 'categories') {
      const cat = categories[idx];
      if (cat) handleCategorySelect(cat.id);
    } else if (section.id === 'motd') {
      motdRef.current?.pressButton(idx === 0 ? 0 : 1);
    } else if (section.id === 'matches') {
      if (idx < upcomingRow.length) navigateToTVMatch(navigate, upcomingRow[idx]);
      else handleViewAllLiveStreams();
    }
  };

  useEffect(() => {
    const unsubscribe = subscribeTVKey(e => {
      if (e.type === 'select') {
        performSelectRef.current();
        return;
      }
      const { direction } = e;
      if (direction === 'left' || direction === 'right') {
        const count = sectionsRef.current[sectionIdxRef.current]?.count ?? 1;
        setItemIdx(prev => Math.max(0, Math.min(count - 1, prev + (direction === 'right' ? 1 : -1))));
      } else {
        const nextSection = Math.max(
          0,
          Math.min(sectionsRef.current.length - 1, sectionIdxRef.current + (direction === 'down' ? 1 : -1))
        );
        setSectionIdx(nextSection);
        setItemIdx(0);
      }
    });
    return unsubscribe;
  }, []);

  // Keep the focused row/section actually visible as it moves.
  useEffect(() => {
    const section = sections[sectionIdx];
    if (!section) return;
    if (section.id === 'categories') {
      catListRef.current?.scrollToIndex({ index: itemIdx, animated: true, viewPosition: 0.5 });
    } else if (section.id === 'matches') {
      if (itemIdx < upcomingRow.length) {
        matchListRef.current?.scrollToIndex({ index: itemIdx, animated: true, viewPosition: 0.5 });
      } else {
        matchListRef.current?.scrollToEnd({ animated: true });
      }
    }
  }, [sectionIdx, itemIdx, sections, upcomingRow.length]);

  useEffect(() => {
    const section = sections[sectionIdx];
    if (!section) return;
    if (section.id === 'nav') {
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
      return;
    }
    const y = sectionYRef.current[section.id];
    if (y !== undefined) {
      scrollViewRef.current?.scrollTo({ y: Math.max(0, y - 12), animated: true });
    }
  }, [sectionIdx, sections]);

  const navFocusedIndex = sections[sectionIdx]?.id === 'nav' ? itemIdx : null;
  const categoriesFocused = sections[sectionIdx]?.id === 'categories';
  const motdFocusedIndex = sections[sectionIdx]?.id === 'motd' ? itemIdx : null;
  const matchesFocused = sections[sectionIdx]?.id === 'matches';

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
    ({ item: cat, index }) => (
      <CategoryTile cat={cat} focused={categoriesFocused && itemIdx === index} onSelect={handleCategorySelect} />
    ),
    [handleCategorySelect, categoriesFocused, itemIdx]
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
  const handleSelectMatch = useCallback((match: LiveMatch) => navigateToTVMatch(navigate, match), [navigate]);
  const renderMatchItem: ListRenderItem<LiveMatch> = useCallback(
    ({ item: match, index }) => (
      <HomeMatchCard match={match} focused={matchesFocused && itemIdx === index} onSelect={handleSelectMatch} />
    ),
    [handleSelectMatch, matchesFocused, itemIdx]
  );

  const seeAllFocused = matchesFocused && itemIdx === upcomingRow.length;
  const seeAllMatchesFooter = useMemo(
    () => (
      <TVFocusable
        style={styles.seeAllTile}
        focusedStyle={styles.seeAllTileFocused}
        focused={seeAllFocused}
        onPress={handleViewAllLiveStreams}
        accessibilityRole="button"
        accessibilityLabel="See all live and upcoming matches"
      >
        <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFillObject} />
        <View style={styles.seeAllTint} pointerEvents="none" />
        <ChevronRight size={30} color="#FFFFFF" strokeWidth={2.6} />
      </TVFocusable>
    ),
    [handleViewAllLiveStreams, seeAllFocused]
  );

  return (
    <View style={styles.container}>
      <View style={{ height: headerHeight }}>
        {heroSources.length > 0 ? (
          <TVFrostedHeader sources={heroSources}>
            <View style={styles.headerContent}>
              <TVGlassNav activeTab={activeTab} onSelectTab={onSelectTab} focusedIndex={navFocusedIndex} />
            </View>
          </TVFrostedHeader>
        ) : (
          <View style={[styles.headerFallback, { height: '100%' }]}>
            <View style={styles.headerContent}>
              <TVGlassNav activeTab={activeTab} onSelectTab={onSelectTab} focusedIndex={navFocusedIndex} />
            </View>
          </View>
        )}
      </View>

      <ScrollView
        ref={scrollViewRef}
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View onLayout={e => { sectionYRef.current.categories = e.nativeEvent.layout.y; }}>
          <Text style={[styles.sectionTitle, styles.textInset]}>Categories</Text>
          <FlatList
            ref={catListRef}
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
        </View>

        {motdMatch ? (
          <View
            style={styles.textInset}
            onLayout={e => { sectionYRef.current.motd = e.nativeEvent.layout.y; }}
          >
            <View style={styles.motdHeaderRow}>
              <Text style={[styles.sectionTitle, { marginBottom: 0 }]}>MATCH OF THE DAY</Text>
              <View style={styles.featuredBadge}>
                <Text style={styles.featuredBadgeText}>FEATURED</Text>
              </View>
            </View>
            <View style={{ marginTop: 14, marginBottom: 28 }}>
              <TVMatchOfTheDayBento
                ref={motdRef}
                match={motdMatch}
                focusedButtonIndex={motdFocusedIndex}
                onPressWatch={handleMotdSelect}
                onPressDetails={handleMotdSelect}
              />
            </View>
          </View>
        ) : null}

        <View onLayout={e => { sectionYRef.current.matches = e.nativeEvent.layout.y; }}>
          <Text style={[styles.sectionTitle, styles.textInset]}>Live &amp; Upcoming</Text>
          <FlatList
            ref={matchListRef}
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
        </View>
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
    width: 88,
    height: 190,
    borderRadius: 44,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: TVGlass.border,
  },
  seeAllTint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: TVGlass.background,
  },
  seeAllTileFocused: {
    borderRadius: 44,
  },
});

export default TVHomeScreen;
