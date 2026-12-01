import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  FlatList,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Modal,
  RefreshControl,
  Platform,
  AppState,
  InteractionManager,
} from 'react-native';
import {
  ChevronDown,
  Check,
  Flame,
  Trophy,
  Activity,
  Shield,
  LucideIcon,
} from 'lucide-react-native';
import Colors from '../theme/colors';
import { SecondaryScreenHeader } from '../components/common/SecondaryScreenHeader';
import { UniversalMatchCard } from '../components/common/UniversalMatchCard';
import { DiscoverMatchup } from '../constants/discoverData';
import { useAppNavigationActions } from '../navigation/NavigationContext';
import { navigateToMatch } from '../navigation/navHelpers';
import { streamingApiService } from '../services/streamingApiService';
import { MatchCardSkeleton } from '../components/common/SkeletonLoader';
import { AppEmptyState } from '../components/common/AppEmptyState';
import {
  sortMatchesWithLiveFirst,
  hasMatchEnded,
  isMatchOnEATDayOffset,
  formatDayPillLabel,
} from '../utils/matchStatus';
import { getCanonicalSport } from '../utils/sportClassifier';
import { isValidFixture } from '../utils/fixtureValidator';

type StreamFilter = 'all' | 'live' | 'upcoming' | 'available';
type SportFilter = 'all' | 'football' | 'american_football' | 'basketball' | 'hockey';

const DAY_OFFSETS = [0, 1, 2];

interface FilterOption {
  id: StreamFilter;
  label: string;
}

const FILTER_OPTIONS: FilterOption[] = [
  { id: 'all', label: 'All Matches' },
  { id: 'live', label: 'Live Now' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'available', label: 'Available Feeds' },
];

const FILTER_SHORT_LABELS: Record<StreamFilter, string> = {
  all: 'All',
  live: 'Live Now',
  upcoming: 'Upcoming',
  available: 'Feeds',
};

interface SportTab {
  id: SportFilter;
  label: string;
  icon: LucideIcon;
}

const SPORT_TABS: SportTab[] = [
  { id: 'all', label: 'All Sports', icon: Flame },
  { id: 'football', label: 'Football', icon: Trophy },
  { id: 'american_football', label: 'American Football', icon: Shield },
  { id: 'basketball', label: 'Basketball', icon: Activity },
  { id: 'hockey', label: 'Hockey', icon: Shield },
];

function parseInitialSport(raw?: string): SportFilter {
  if (!raw) return 'all';
  const s = raw.toLowerCase().trim();
  if (s === 'football' || s === 'soccer' || s === 'pl' || s === 'ucl' || s === 'laliga' || s === 'seriea' || s === 'bundesliga') return 'football';
  if (s === 'nfl' || s === 'american_football') return 'american_football';
  if (s === 'nba' || s === 'basketball') return 'basketball';
  if (s === 'nhl' || s === 'hockey') return 'hockey';
  return 'all';
}

interface AllLiveStreamsScreenProps {
  initialSportParam?: string;
}

export const AllLiveStreamsScreen: React.FC<AllLiveStreamsScreenProps> = ({ initialSportParam }) => {
  const { navigate } = useAppNavigationActions();
  const initialSport = useMemo(() => parseInitialSport(initialSportParam), [initialSportParam]);

  const [selectedDayOffset, setSelectedDayOffset] = useState<number>(0);
  const [isManualDaySelection, setIsManualDaySelection] = useState<boolean>(false);
  const [allStreamMatches, setAllStreamMatches] = useState<DiscoverMatchup[]>(() => {
    const cached = streamingApiService.getCachedLiveMatches();
    if (cached && cached.length > 0) {
      return cached
        .filter(m => isValidFixture(m) && !hasMatchEnded(m) && isMatchOnEATDayOffset(m, 0))
        .map(m => streamingApiService.convertLiveMatchToMatchup(m))
        .filter(m => m.status !== 'FT');
    }
    return [];
  });
  const [isLoading, setIsLoading] = useState(() => allStreamMatches.length === 0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [hasUserPickedFilter, setHasUserPickedFilter] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<StreamFilter>(() =>
    allStreamMatches.some(m => m.status === 'LIVE') ? 'live' : 'all'
  );
  const [selectedSport, setSelectedSport] = useState<SportFilter>(initialSport);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  useEffect(() => {
    if (initialSportParam) {
      setSelectedSport(parseInitialSport(initialSportParam));
    }
  }, [initialSportParam]);

  const loadMatches = useCallback(
    async (dayOffset = selectedDayOffset, manual = isManualDaySelection, forceRefresh = false) => {
      try {
        const res = await streamingApiService.getMatchesForDay(manual ? dayOffset : 0, {
          autoAdvance: !manual,
          forceRefresh,
        });
        const converted = res.matches
          .filter(m => isValidFixture(m) && !hasMatchEnded(m))
          .map(m => streamingApiService.convertLiveMatchToMatchup(m))
          .filter(m => m.status !== 'FT');

        setAllStreamMatches(converted);
        if (!manual && res.resolvedDayOffset !== selectedDayOffset) {
          setSelectedDayOffset(res.resolvedDayOffset);
        }
        if (!hasUserPickedFilter) {
          const hasLive = converted.some(m => m.status === 'LIVE');
          if (res.resolvedDayOffset > 0 || !hasLive) {
            setSelectedFilter('all');
          }
        }
      } catch {
        // Keep existing matches on error
      } finally {
        setIsLoading(false);
      }
    },
    [selectedDayOffset, isManualDaySelection, hasUserPickedFilter]
  );

  useEffect(() => {
    const unsubscribe = streamingApiService.subscribe(live => {
      if (!Array.isArray(live)) return;
      const converted = live
        .filter(
          m =>
            isValidFixture(m) &&
            streamingApiService.isActiveNonEndedMatch(m) &&
            isMatchOnEATDayOffset(m, selectedDayOffset)
        )
        .map(m => streamingApiService.convertLiveMatchToMatchup(m))
        .filter(m => m.status !== 'FT');

      if (converted.length > 0) {
        setAllStreamMatches(converted);
      } else if (!isManualDaySelection && selectedDayOffset === 0) {
        streamingApiService
          .getMatchesForDay(0, { autoAdvance: true, forceRefresh: false })
          .then(res => {
            const nextConverted = res.matches
              .filter(m => isValidFixture(m) && !hasMatchEnded(m))
              .map(m => streamingApiService.convertLiveMatchToMatchup(m))
              .filter(m => m.status !== 'FT');
            setAllStreamMatches(nextConverted);
            if (res.resolvedDayOffset !== 0) {
              setSelectedDayOffset(res.resolvedDayOffset);
              if (!hasUserPickedFilter) setSelectedFilter('all');
            }
          })
          .catch(() => {});
      } else {
        setAllStreamMatches([]);
      }
    });

    const interactionTask = InteractionManager.runAfterInteractions(() => {
      loadMatches(selectedDayOffset, isManualDaySelection, false);
    });

    const interval = setInterval(() => {
      if (AppState.currentState === 'active') {
        loadMatches(selectedDayOffset, isManualDaySelection, false);
      }
    }, 25000);

    return () => {
      unsubscribe();
      interactionTask.cancel();
      clearInterval(interval);
    };
  }, [loadMatches, selectedDayOffset, isManualDaySelection, hasUserPickedFilter]);

  const handleSelectDayOffset = useCallback(
    (dayOffset: number) => {
      setIsManualDaySelection(true);
      setSelectedDayOffset(dayOffset);
      if (dayOffset > 0 && selectedFilter === 'live') {
        setSelectedFilter('all');
      }
      const cached = streamingApiService
        .getCachedLiveMatches()
        .filter(
          m =>
            isValidFixture(m) &&
            streamingApiService.isActiveNonEndedMatch(m) &&
            isMatchOnEATDayOffset(m, dayOffset)
        )
        .map(m => streamingApiService.convertLiveMatchToMatchup(m))
        .filter(m => m.status !== 'FT');
      setAllStreamMatches(sortMatchesWithLiveFirst(cached));
      if (cached.length === 0) {
        setIsLoading(true);
      }
      loadMatches(dayOffset, true, false);
    },
    [loadMatches, selectedFilter]
  );

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadMatches(selectedDayOffset, isManualDaySelection, true);
    setIsRefreshing(false);
  };

  const filteredMatches = useMemo(() => {
    const filtered = allStreamMatches.filter(m => {
      if (!isValidFixture(m) || m.status === 'FT' || hasMatchEnded(m)) return false;

      // Sport filter
      if (selectedSport !== 'all') {
        const canonical = getCanonicalSport(m.sport, m.competition);
        if (selectedSport === 'football') {
          if (canonical !== 'soccer') return false;
        } else if (selectedSport === 'american_football') {
          if (canonical !== 'american_football') return false;
        } else if (selectedSport === 'basketball') {
          if (canonical !== 'basketball') return false;
        } else if (selectedSport === 'hockey') {
          if (canonical !== 'hockey') return false;
        }
      }

      // Status filter
      if (selectedFilter === 'live') return m.status === 'LIVE';
      if (selectedFilter === 'upcoming') return m.status === 'UPCOMING';
      if (selectedFilter === 'available') return m.hasLiveBroadcast;
      return true;
    });

    return sortMatchesWithLiveFirst(filtered);
  }, [allStreamMatches, selectedFilter, selectedSport]);

  const liveCount = allStreamMatches.filter(m => m.status === 'LIVE').length;
  const activeDayLabel = formatDayPillLabel(selectedDayOffset);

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
      {/* ── TOP APP BAR (CURVED SECONDARY HEADER WITH MATCH COUNT & FILTER DROPDOWN) ── */}
      <SecondaryScreenHeader
        title="LIVE STREAMS"
        subtitle={
          selectedFilter === 'live'
            ? liveCount > 0
              ? `${liveCount} Live Matches`
              : `No Live Matches · ${activeDayLabel}`
            : selectedFilter === 'upcoming'
            ? `${filteredMatches.length} Upcoming · ${activeDayLabel}`
            : `${filteredMatches.length} Matches · ${activeDayLabel}`
        }
        rightCustomComponent={
          <TouchableOpacity
            activeOpacity={0.8}
            style={styles.headerDropdownTrigger}
            onPress={() => setIsDropdownOpen(true)}
            accessibilityLabel="Filter live streams"
          >
            {selectedFilter === 'live' && <View style={styles.headerLiveDot} />}
            <Text style={styles.headerDropdownText} numberOfLines={1}>
              {FILTER_SHORT_LABELS[selectedFilter]}
            </Text>
            <ChevronDown size={13} color="#FFFFFF" strokeWidth={2.4} style={{ marginLeft: 4 }} />
          </TouchableOpacity>
        }
      />

      {/* ── DROPDOWN SELECTION MODAL ── */}
      <Modal
        visible={isDropdownOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsDropdownOpen(false)}
        statusBarTranslucent
      >
        <TouchableWithoutFeedback onPress={() => setIsDropdownOpen(false)}>
          <View style={styles.modalBackdrop}>
            <TouchableWithoutFeedback onPress={e => e.stopPropagation()}>
              <View style={styles.dropdownCard}>
                <Text style={styles.dropdownCardHeader}>Filter Streams</Text>

                {FILTER_OPTIONS.map(opt => {
                  const isSelected = selectedFilter === opt.id;
                  const count =
                    opt.id === 'all'
                      ? allStreamMatches.length
                      : opt.id === 'live'
                      ? liveCount
                      : opt.id === 'upcoming'
                      ? allStreamMatches.filter(m => m.status === 'UPCOMING').length
                      : allStreamMatches.filter(m => m.hasLiveBroadcast).length;

                  return (
                    <TouchableOpacity
                      key={opt.id}
                      activeOpacity={0.75}
                      style={[
                        styles.dropdownCardItem,
                        isSelected && styles.dropdownCardItemActive,
                      ]}
                      onPress={() => {
                        setHasUserPickedFilter(true);
                        setSelectedFilter(opt.id);
                        setIsDropdownOpen(false);
                      }}
                    >
                      <View style={styles.itemLeftRow}>
                        {opt.id === 'live' && <View style={styles.menuLiveRedDot} />}
                        <Text
                          style={[
                            styles.dropdownItemLabel,
                            isSelected && styles.dropdownItemLabelActive,
                          ]}
                        >
                          {opt.label} ({count})
                        </Text>
                      </View>
                      {isSelected && (
                        <Check size={15} color="#7952FC" strokeWidth={2.8} />
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </TouchableWithoutFeedback>
          </View>
        </TouchableWithoutFeedback>
      </Modal>

      {/* ── CLICKABLE DAY PILLS + SPORT CATEGORY FILTER STRIP ── */}
      <View style={styles.sportTabsContainer}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.dayTabsScroll}
        >
          {DAY_OFFSETS.map(offset => {
            const active = selectedDayOffset === offset;
            return (
              <TouchableOpacity
                key={`day-${offset}`}
                activeOpacity={0.78}
                style={[styles.dayChip, active && styles.dayChipActive]}
                onPress={() => handleSelectDayOffset(offset)}
              >
                <Text style={[styles.dayChipText, active && styles.dayChipTextActive]}>
                  {formatDayPillLabel(offset)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.sportTabsScroll}
        >
          {SPORT_TABS.map(tab => {
            const isTabActive = selectedSport === tab.id;
            const Icon = tab.icon;
            return (
              <TouchableOpacity
                key={tab.id}
                activeOpacity={0.75}
                style={[styles.sportTabChip, isTabActive && styles.sportTabChipActive]}
                onPress={() => setSelectedSport(tab.id)}
              >
                <Icon
                  size={13}
                  color={isTabActive ? '#FFFFFF' : '#A098B5'}
                  strokeWidth={isTabActive ? 2.5 : 2}
                />
                <Text style={[styles.sportTabText, isTabActive && styles.sportTabTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* ── MAIN RESPONSIVE TWO-COLUMN MATCH-CARD GRID ── */}
      <FlatList
        data={filteredMatches}
        keyExtractor={keyExtractor}
        numColumns={2}
        columnWrapperStyle={styles.gridRow}
        contentContainerStyle={styles.flatListContent}
        showsVerticalScrollIndicator={false}
        initialNumToRender={6}
        maxToRenderPerBatch={6}
        windowSize={5}
        removeClippedSubviews={Platform.OS === 'android'}
        updateCellsBatchingPeriod={50}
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
          isLoading && allStreamMatches.length === 0 ? (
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
              variant="streams"
              title={`No Fixtures for ${activeDayLabel}`}
              subtitle={`No ${selectedSport === 'all' ? '' : `${selectedSport.replace('_', ' ')} `}matches match the active filters for ${activeDayLabel}.`}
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
    backgroundColor: '#0E0D14',
  },
  headerDropdownTrigger: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 5.5,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.25)',
  },
  headerLiveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#EF4444',
    marginRight: 5,
  },
  headerDropdownText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
    paddingTop: 80,
    paddingRight: 16,
  },
  dropdownCard: {
    width: 210,
    backgroundColor: '#1E1730',
    borderRadius: 16,
    padding: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.45,
    shadowRadius: 10,
    elevation: 10,
  },
  dropdownCardHeader: {
    fontSize: 11,
    fontWeight: '700',
    color: '#A098B5',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    paddingHorizontal: 8,
    paddingVertical: 5,
    marginBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#281E40',
  },
  dropdownCardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: 8,
  },
  dropdownCardItemActive: {
    backgroundColor: '#2A2045',
  },
  itemLeftRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  menuLiveRedDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#EF4444',
    marginRight: 6,
  },
  dropdownItemLabel: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#A098B5',
  },
  dropdownItemLabelActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  sportTabsContainer: {
    backgroundColor: '#161224',
    paddingVertical: 8,
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#241C38',
  },
  dayTabsScroll: {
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
  sportTabsScroll: {
    paddingHorizontal: 16,
    gap: 8,
  },
  sportTabChip: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 16,
    backgroundColor: '#251D3A',
    gap: 6,
  },
  sportTabChipActive: {
    backgroundColor: '#7952FC',
  },
  sportTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#A098B5',
  },
  sportTabTextActive: {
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
});

export default AllLiveStreamsScreen;
