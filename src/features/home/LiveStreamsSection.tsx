import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { RotateCcw } from 'lucide-react-native';
import Colors from '../../theme/colors';
import { LiveMatch } from '../../constants/mockData';
import { LiveMatchCard } from './LiveMatchCard';

import { MatchCardSkeleton } from '../../components/common/SkeletonLoader';
import { AppEmptyState } from '../../components/common/AppEmptyState';

interface LiveStreamsSectionProps {
  matches: LiveMatch[];
  isLoading?: boolean;
  title?: string;
  hasActiveFilter?: boolean;
  onResetFilters?: () => void;
  onViewAllPress?: () => void;
  onMatchPress?: (match: LiveMatch) => void;
}

export const LiveStreamsSection: React.FC<LiveStreamsSectionProps> = React.memo(({
  matches,
  isLoading = false,
  title = 'Live & Upcoming streams',
  hasActiveFilter = false,
  onResetFilters,
  onViewAllPress,
  onMatchPress,
}) => {
  // Cap carousel to top 12 featured matches to guarantee high FPS and instant touch responsiveness.
  const carouselMatches = React.useMemo(() => matches.slice(0, 12), [matches]);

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

      {/* ── HORIZONTAL SCROLLABLE LIVE & UPCOMING CARDS OR EMPTY STATE ── */}
      {!isLoading && carouselMatches.length === 0 ? (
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
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {isLoading && carouselMatches.length === 0 ? (
            <>
              <View style={{ width: 280, marginRight: 12 }}>
                <MatchCardSkeleton />
              </View>
              <View style={{ width: 280, marginRight: 12 }}>
                <MatchCardSkeleton />
              </View>
            </>
          ) : (
            carouselMatches.map(match => (
              <LiveMatchCard
                key={match.id}
                match={match}
                onPress={() => onMatchPress?.(match)}
              />
            ))
          )}
        </ScrollView>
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
});

export default LiveStreamsSection;
