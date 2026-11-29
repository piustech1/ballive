import React from 'react';
import {
  Modal,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Bell, BellRing } from 'lucide-react-native';
import Colors from '../../../theme/colors';
import { SecondaryScreenHeader } from '../../../components/common/SecondaryScreenHeader';
import { AppEmptyState } from '../../../components/common/AppEmptyState';
import { TeamCrest } from '../../../components/common/TeamCrest';
import { DiscoverMatchup, UPCOMING_HIGHLIGHTS } from '../../../constants/discoverData';
import type { LiveMatch } from '../../../constants/mockData';
import { streamingApiService } from '../../../services/streamingApiService';

interface MatchRemindersModalProps {
  visible: boolean;
  matchReminderIds: string[];
  matchRemindersMeta?: Record<string, DiscoverMatchup>;
  onToggleReminder: (matchOrId: string | DiscoverMatchup | LiveMatch) => void;
  onClose: () => void;
}

export const MatchRemindersModal: React.FC<MatchRemindersModalProps> = ({
  visible,
  matchReminderIds,
  matchRemindersMeta,
  onToggleReminder,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const fixtureList = React.useMemo(() => {
    const byId = new Map<string, DiscoverMatchup>();
    if (matchRemindersMeta) {
      Object.values(matchRemindersMeta).forEach(m => {
        if (m?.id) byId.set(m.id, m);
      });
    }
    streamingApiService
      .getCachedUpcomingMatches()
      .filter(m => m.status === 'UPCOMING')
      .slice(0, 12)
      .forEach(m => {
        const converted = streamingApiService.convertLiveMatchToMatchup(m);
        if (!byId.has(converted.id)) {
          byId.set(converted.id, converted);
        }
      });
    UPCOMING_HIGHLIGHTS.forEach(m => {
      if (!byId.has(m.id)) byId.set(m.id, m);
    });
    return Array.from(byId.values());
  }, [matchRemindersMeta, visible]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <SecondaryScreenHeader
          title="Match Reminders"
          subtitle={`${matchReminderIds.length} ${matchReminderIds.length === 1 ? 'alert' : 'alerts'} scheduled`}
          onBack={onClose}
        />

        {/* Content List */}
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingBottom: Math.max(insets.bottom + 18, 24) },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <Text style={styles.sectionHeading}>UPCOMING FIXTURES</Text>

          {fixtureList.map(matchup => {
            const isReminderSet = matchReminderIds.includes(matchup.id);

            return (
              <View key={matchup.id} style={styles.matchCard}>
                {/* Tournament Tag & Kickoff */}
                <View style={styles.cardTopRow}>
                  <Text style={styles.compName}>{matchup.competition}</Text>
                  <Text style={styles.kickoffTag}>
                    {matchup.kickoffDate} • {matchup.kickoffTime}
                  </Text>
                </View>

                {/* Matchup Teams Row */}
                <View style={styles.teamsRow}>
                  {/* Home */}
                  <View style={styles.teamSide}>
                    <TeamCrest
                      uri={matchup.homeTeam.crestUrl}
                      teamId={matchup.homeTeam.id}
                      teamName={matchup.homeTeam.name}
                      sport={matchup.sport}
                      size={36}
                      containerStyle={styles.crestFlatContainer}
                    />
                    <Text style={styles.teamName} numberOfLines={1}>
                      {matchup.homeTeam.name}
                    </Text>
                  </View>

                  {/* VS */}
                  <View style={styles.vsBox}>
                    <Text style={styles.vsText}>VS</Text>
                  </View>

                  {/* Away */}
                  <View style={styles.teamSide}>
                    <TeamCrest
                      uri={matchup.awayTeam.crestUrl}
                      teamId={matchup.awayTeam.id}
                      teamName={matchup.awayTeam.name}
                      sport={matchup.sport}
                      size={36}
                      containerStyle={styles.crestFlatContainer}
                    />
                    <Text style={styles.teamName} numberOfLines={1}>
                      {matchup.awayTeam.name}
                    </Text>
                  </View>
                </View>

                {/* Card Footer: Venue & Reminder Action */}
                <View style={styles.cardFooter}>
                  <Text style={styles.venueText} numberOfLines={1}>
                    📍 {matchup.venue || 'Stadium Broadcast'}
                  </Text>

                  <TouchableOpacity
                    style={[styles.reminderBtn, isReminderSet && styles.reminderBtnActive]}
                    onPress={() => onToggleReminder(matchup)}
                    activeOpacity={0.75}
                    accessibilityRole="button"
                    accessibilityLabel={isReminderSet ? 'Cancel reminder' : 'Set reminder'}
                  >
                    {isReminderSet ? (
                      <>
                        <BellRing size={14} color="#A58BFC" strokeWidth={2.4} />
                        <Text style={styles.reminderBtnTextActive}>Reminded</Text>
                      </>
                    ) : (
                      <>
                        <Bell size={14} color={Colors.textSecondary} strokeWidth={2} />
                        <Text style={styles.reminderBtnText}>Remind Me</Text>
                      </>
                    )}
                  </TouchableOpacity>
                </View>
              </View>
            );
          })}

          {matchReminderIds.length === 0 && (
            <AppEmptyState
              variant="notifications"
              compact
              title="No match reminders set"
              subtitle="Tap Remind Me on any fixture above to get notified 15 minutes before kickoff."
            />
          )}
        </ScrollView>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'android' ? 20 : 16,
    paddingBottom: 16,
    backgroundColor: Colors.headerPurple,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCenter: {
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: Colors.textPrimary,
  },
  headerSubtitle: {
    fontSize: 12,
    color: Colors.textSecondary,
    marginTop: 2,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 20,
    gap: 14,
  },
  sectionHeading: {
    fontSize: 12,
    fontWeight: '700',
    color: Colors.textMuted,
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  matchCard: {
    backgroundColor: Colors.surfaceCard,
    borderRadius: 18,
    padding: 16,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  compName: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  kickoffTag: {
    fontSize: 11,
    color: '#A58BFC',
    fontWeight: '700',
  },
  teamsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  teamSide: {
    flex: 1,
    alignItems: 'center',
  },
  crestFlatContainer: {
    marginBottom: 6,
    backgroundColor: 'transparent',
    alignItems: 'center',
    justifyContent: 'center',
  },
  teamName: {
    fontSize: 13,
    fontWeight: '700',
    color: Colors.textPrimary,
    textAlign: 'center',
  },
  vsBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    marginHorizontal: 8,
  },
  vsText: {
    fontSize: 11,
    fontWeight: '800',
    color: Colors.textMuted,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255, 255, 255, 0.04)',
  },
  venueText: {
    fontSize: 11,
    color: Colors.textMuted,
    flex: 1,
    marginRight: 10,
  },
  reminderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 12,
    gap: 6,
  },
  reminderBtnActive: {
    backgroundColor: 'rgba(121, 82, 252, 0.16)',
  },
  reminderBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: Colors.textSecondary,
  },
  reminderBtnTextActive: {
    fontSize: 12,
    fontWeight: '700',
    color: '#A58BFC',
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
    backgroundColor: Colors.surfaceCard,
    borderRadius: 18,
    marginTop: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: Colors.textPrimary,
    marginTop: 12,
    marginBottom: 6,
  },
  emptySubtitle: {
    fontSize: 13,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 18,
  },
});
