import React, { useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  ListRenderItem,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from 'react-native';
import { RotateCcw } from 'lucide-react-native';
import Colors from '../../theme/colors';
import { LiveMatch } from '../../constants/mockData';
import { LiveMatchCard } from './LiveMatchCard';

import {
  MatchCardSkeleton,
  SkeletonPulseGroup,
} from '../../components/common/SkeletonLoader';
import { AppEmptyState } from '../../components/common/AppEmptyState';

interface LiveStreamsSectionProps {
  matches: LiveMatch[];
  isLoading?: boolean;
  hasError?: boolean;
  onRetry?: () => void;
  title?: string;
  hasActiveFilter?: boolean;
  onResetFilters?: () => void;
  onViewAllPress?: () => void;
  onMatchPress?: (match: LiveMatch) => void;
}

export const LiveStreamsSection: React.FC<LiveStreamsSectionProps> = React.memo(({
  matches,
  isLoading = false,
  hasError = false,
  onRetry,
  title = 'Live & Upcoming streams',
  hasActiveFilter = false,
  onResetFilters,
  onViewAllPress,
  onMatchPress,
}) => {
  // Cap carousel to top 12 featured matches and virtualize so only visible cards mount synchronously.
  const carouselMatches = React.useMemo(() => matches.slice(0, 12), [matches]);

  const keyExtractor = useCallback((item: LiveMatch) => item.id, []);

  const renderMatchItem: ListRenderItem<LiveMatch> = useCallback(
    ({ item }) => <LiveMatchCard match={item} onPress={() => onMatchPress?.(item)} />,
    [onMatchPress]
  );

  const getItemLayout = useCallback(
    (_: ArrayLike<LiveMatch> | null | undefined, index: number) => ({
      length: 264,
      offset: 264 * index,
      index,
    }),
    []
  );

  return (
    <View style={styles.container}>
      {/* ── SECTION HEADER: Live & Upcoming streams (Left) + View all (Right) ── */}
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>{title}</Text>
        <TouchableOpacity
          onPress={onViewAllPress}
          activeOpacity={0.7}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={styles.viewAllText}>View all</Text>
        </TouchableOpacity>
      </View>

      {/* ── VIRTUALIZED HORIZONTAL LIVE & UPCOMING CAROUSEL ── */}
      {isLoading && carouselMatches.length === 0 ? (
        <SkeletonPulseGroup>
          <View style={[styles.scrollContent, styles.skeletonRow]}>
            <MatchCardSkeleton variant="carousel" />
            <MatchCardSkeleton variant="carousel" />
          </View>
        </SkeletonPulseGroup>
      ) : hasError && carouselMatches.length === 0 ? (
        <AppEmptyState
          variant="streams"
          compact
          title="Unable to load matches"
          subtitle="Check your connection and try refreshing the live feed."
          actionLabel={onRetry ? 'Try again' : undefined}
          ActionIcon={onRetry ? RotateCcw : undefined}
          onAction={onRetry}
        />
      ) : !isLoading && carouselMatches.length === 0 ? (
        <AppEmptyState
          variant={hasActiveFilter ? 'search' : 'streams'}
          compact
          title={hasActiveFilter ? 'No matching fixtures' : 'No active streams right now'}
          subtitle={
            hasActiveFilter
              ? 'No matches match your current search or filter settings.'
              : 'Live broadcasts and upcoming scheduled kickoffs will appear here automatically.'
          }
          actionLabel={hasActiveFilter && onResetFilters ? 'Reset filters' : undefined}
          ActionIcon={hasActiveFilter ? RotateCcw : undefined}
          onAction={hasActiveFilter && onResetFilters ? onResetFilters : undefined}
        />
      ) : (
        <FlatList
          horizontal
          data={carouselMatches}
          keyExtractor={keyExtractor}
          renderItem={renderMatchItem}
          getItemLayout={getItemLayout}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
          initialNumToRender={3}
          maxToRenderPerBatch={3}
          windowSize={3}
          removeClippedSubviews={Platform.OS === 'android'}
        />
      )}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    marginTop: 16,
    marginBottom: 6,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.textPrimary,
    letterSpacing: -0.3,
  },
  viewAllText: {
    fontSize: 13,
    fontWeight: '600',
    color: Colors.textSecondary,
    letterSpacing: -0.2,
  },
  scrollContent: {
    paddingLeft: 20,
    paddingRight: 4,
  },
  skeletonRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});

export default LiveStreamsSection;
