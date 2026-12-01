import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { RotateCcw, Calendar } from 'lucide-react-native';
import Colors from '../../theme/colors';
import { LiveMatch } from '../../constants/mockData';
import { LiveMatchCard } from './LiveMatchCard';

import { MatchCardSkeleton } from '../../components/common/SkeletonLoader';
import { AppEmptyState } from '../../components/common/AppEmptyState';
import { formatDayPillLabel } from '../../utils/matchStatus';

interface LiveStreamsSectionProps {
  matches: LiveMatch[];
  isLoading?: boolean;
  title?: string;
  selectedDayOffset?: number;
  onSelectDayOffset?: (dayOffset: number) => void;
  hasActiveFilter?: boolean;
  onResetFilters?: () => void;
  onViewAllPress?: () => void;
  onMatchPress?: (match: LiveMatch) => void;
}

const DAY_OFFSETS = [0, 1, 2];

export const LiveStreamsSection: React.FC<LiveStreamsSectionProps> = ({
  matches,
  isLoading = false,
  title = 'Live & Upcoming streams',
  selectedDayOffset = 0,
  onSelectDayOffset,
  hasActiveFilter = false,
  onResetFilters,
  onViewAllPress,
  onMatchPress,
}) => {
  // Cap carousel to top 12 featured matches to guarantee high FPS and instant touch responsiveness.
  // The full catalog is accessed without limitation via the "View all" screen.
  const carouselMatches = React.useMemo(() => matches.slice(0, 12), [matches]);
  const dayLabel = formatDayPillLabel(selectedDayOffset);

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

      {/* ── CLICKABLE DAY SELECTOR PILLS (Today / Tomorrow / +2d) ── */}
      {onSelectDayOffset && (
        <View style={styles.dayPillsRow}>
          {DAY_OFFSETS.map(offset => {
            const isActive = selectedDayOffset === offset;
            const label = formatDayPillLabel(offset);
            return (
              <TouchableOpacity
                key={offset}
                activeOpacity={0.78}
                onPress={() => onSelectDayOffset(offset)}
                style={[styles.dayPill, isActive && styles.dayPillActive]}
                accessibilityRole="button"
                accessibilityState={{ selected: isActive }}
                accessibilityLabel={`Show ${label} matches`}
              >
                {offset === 0 && isActive ? <View style={styles.todayActiveDot} /> : null}
                <Text style={[styles.dayPillText, isActive && styles.dayPillTextActive]}>
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* ── HORIZONTAL SCROLLABLE LIVE CARDS OR EMPTY STATE ── */}
      {!isLoading && carouselMatches.length === 0 ? (
        <AppEmptyState
          variant={hasActiveFilter ? 'search' : 'streams'}
          compact
          title={hasActiveFilter ? 'No matching fixtures' : `No active fixtures for ${dayLabel}`}
          subtitle={
            hasActiveFilter
              ? 'No matches match your current search or filter settings.'
              : selectedDayOffset === 0
              ? 'All remaining games today have concluded or no kickoff is scheduled. Switch to Tomorrow to browse upcoming fixtures.'
              : `No live broadcasts or scheduled kickoffs found for ${dayLabel}.`
          }
          actionLabel={
            hasActiveFilter && onResetFilters
              ? 'Reset filters'
              : selectedDayOffset === 0 && onSelectDayOffset
              ? 'See Tomorrow'
              : undefined
          }
          ActionIcon={hasActiveFilter ? RotateCcw : Calendar}
          onAction={
            hasActiveFilter && onResetFilters
              ? onResetFilters
              : selectedDayOffset === 0 && onSelectDayOffset
              ? () => onSelectDayOffset(1)
              : undefined
          }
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
};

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
    marginBottom: 10,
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
  dayPillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    marginBottom: 12,
    gap: 8,
  },
  dayPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#1B152C',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.08)',
  },
  dayPillActive: {
    backgroundColor: '#7952FC',
    borderColor: '#9171FF',
  },
  todayActiveDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#FFFFFF',
    marginRight: 5,
  },
  dayPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#A098B5',
    letterSpacing: -0.1,
  },
  dayPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  scrollContent: {
    paddingLeft: 20,
    paddingRight: 4,
  },
});

export default LiveStreamsSection;
