import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  StatusBar,
  RefreshControl,
} from 'react-native';
import Colors from '../theme/colors';
import { Header } from '../components/common/Header';
import { CompetitionCategories } from '../features/home/CompetitionCategories';
import { LiveStreamsSection } from '../features/home/LiveStreamsSection';
import { LiveMatch } from '../constants/mockData';

import { useAppNavigation } from '../navigation/NavigationContext';
import { navigateToMatch } from '../navigation/navHelpers';
import { useMatchOfTheDay } from '../hooks/useMatchOfTheDay';
import { MatchOfTheDayTicker } from '../features/home/MatchOfTheDayTicker';
import { FilterBottomSheet } from '../features/home/FilterBottomSheet';
import { QuickAccessLauncher } from '../features/home/QuickAccessLauncher';
import { streamingApiService } from '../services/streamingApiService';
import { startupPreloader } from '../services/startupPreloader';
import {
  sortMatchesWithLiveFirst,
  hasMatchEnded,
  isMatchOnEATDayOffset,
} from '../utils/matchStatus';
import { getCategoryHeaderMeta, matchesCategoryFilter } from '../utils/categoryFilter';

export const HomeScreen: React.FC = () => {
  const { navigate } = useAppNavigation();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [selectedDayOffset, setSelectedDayOffset] = useState<number>(0);
  const [isManualDaySelection, setIsManualDaySelection] = useState<boolean>(false);

  // Live match state with real API wiring (zero mock data)
  const [liveMatches, setLiveMatches] = useState<LiveMatch[]>(() =>
    streamingApiService
      .getCachedLiveMatches()
      .filter(m => !hasMatchEnded(m) && isMatchOnEATDayOffset(m, 0))
  );
  const [isLoading, setIsLoading] = useState(() => streamingApiService.getCachedLiveMatches().length === 0);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadRealMatches = useCallback(
    async (dayOffset = selectedDayOffset, manual = isManualDaySelection, forceRefresh = false) => {
      try {
        const res = await streamingApiService.getMatchesForDay(manual ? dayOffset : 0, {
          autoAdvance: !manual,
          forceRefresh,
        });
        setLiveMatches(res.matches);
        if (!manual && res.resolvedDayOffset !== selectedDayOffset) {
          setSelectedDayOffset(res.resolvedDayOffset);
        }
        if (res.matches.length > 0) {
          startupPreloader.preloadMatches(res.matches);
        }
      } catch {
        // Keep existing matches on network error
      } finally {
        setIsLoading(false);
      }
    },
    [selectedDayOffset, isManualDaySelection]
  );

  useEffect(() => {
    const unsubscribe = streamingApiService.subscribe(live => {
      if (!Array.isArray(live)) return;
      const dayPool = live.filter(
        m =>
          streamingApiService.isActiveNonEndedMatch(m) &&
          isMatchOnEATDayOffset(m, selectedDayOffset)
      );
      if (dayPool.length > 0) {
        setLiveMatches(dayPool);
      } else if (!isManualDaySelection && selectedDayOffset === 0) {
        // Active day collapsed to 0 remaining live/upcoming matches -> auto-advance to next day
        streamingApiService
          .getMatchesForDay(0, { autoAdvance: true, forceRefresh: false })
          .then(res => {
            setLiveMatches(res.matches);
            if (res.resolvedDayOffset !== 0) {
              setSelectedDayOffset(res.resolvedDayOffset);
            }
          })
          .catch(() => {});
      } else {
        setLiveMatches([]);
      }
    });
    loadRealMatches(selectedDayOffset, isManualDaySelection, false);
    const timer = setInterval(() => loadRealMatches(selectedDayOffset, isManualDaySelection, false), 25000);
    return () => {
      unsubscribe();
      clearInterval(timer);
    };
  }, [loadRealMatches, selectedDayOffset, isManualDaySelection]);

  const handleSelectDayOffset = useCallback(
    (dayOffset: number) => {
      setIsManualDaySelection(true);
      setSelectedDayOffset(dayOffset);
      const cachedPool = streamingApiService
        .getCachedLiveMatches()
        .filter(
          m =>
            streamingApiService.isActiveNonEndedMatch(m) &&
            isMatchOnEATDayOffset(m, dayOffset)
        );
      setLiveMatches(sortMatchesWithLiveFirst(cachedPool));
      if (cachedPool.length === 0) {
        setIsLoading(true);
      }
      loadRealMatches(dayOffset, true, false);
    },
    [loadRealMatches]
  );

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([loadRealMatches(selectedDayOffset, isManualDaySelection, true), refreshMotd()]);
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

    return sortMatchesWithLiveFirst(filtered);
  }, [liveMatches, searchQuery, selectedCategoryId, competitionFilter, statusFilter]);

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

  const isFilterApplied = Boolean(
    searchQuery.trim() ||
    selectedCategoryId ||
    statusFilter !== 'all' ||
    competitionFilter !== 'all'
  );
  const displayedMatches = filteredMatches;

  const { motdMatch, refreshMotd } = useMatchOfTheDay(displayedMatches.length > 0 ? displayedMatches : liveMatches);

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      {/* ── SCREEN HEADER (Status Bar + 2x2 Grid + Bell + Branding + Search + Filter) ── */}
      <Header
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onFilterPress={handleFilterPress}
        onMenuPress={handleMenuPress}
        onNotificationsPress={handleNotificationsPress}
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

        {/* 2. Live & Upcoming Streams Section (Day-scoped + auto next-day advance) */}
        <LiveStreamsSection
          matches={displayedMatches}
          isLoading={isLoading}
          selectedDayOffset={selectedDayOffset}
          onSelectDayOffset={handleSelectDayOffset}
          hasActiveFilter={isFilterApplied}
          onResetFilters={() => {
            setSearchQuery('');
            setSelectedCategoryId(null);
            setStatusFilter('all');
            setCompetitionFilter('all');
            setIsManualDaySelection(false);
          }}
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
};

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
