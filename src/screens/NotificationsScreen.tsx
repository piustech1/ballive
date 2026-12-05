import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
} from 'react-native';
import {
  Bell,
  BellRing,
  Trash2,
  Calendar,
  Sparkles,
  ChevronRight,
} from 'lucide-react-native';
import Colors from '../theme/colors';
import { SecondaryScreenHeader } from '../components/common/SecondaryScreenHeader';
import { AppEmptyState } from '../components/common/AppEmptyState';
import { useProfile } from '../hooks/useProfile';
import { UPCOMING_HIGHLIGHTS, DiscoverMatchup } from '../constants/discoverData';
import { useAppNavigationActions } from '../navigation/NavigationContext';
import { navigateToMatch, determineMatchRoute, findCompetitionById } from '../navigation/navHelpers';
import { streamingApiService } from '../services/streamingApiService';
import { getCurrentUser } from '../services/authService';
import {
  subscribeToNotificationInbox,
  markNotificationRead,
  InboxNotification,
} from '../services/notificationService';
import { formatRelativeTime } from '../utils/newsFormatters';

const NOTIFICATION_ICON: Record<InboxNotification['type'], typeof Bell> = {
  match_upcoming: Bell,
  match_live: BellRing,
  match_finished: Calendar,
  follow_update: Sparkles,
  announcement: Sparkles,
};

export const NotificationsScreen: React.FC = () => {
  const { goBack, navigate, switchTab } = useAppNavigationActions();
  const { profile, toggleMatchReminder } = useProfile();

  const [inboxItems, setInboxItems] = React.useState<InboxNotification[]>([]);

  React.useEffect(() => {
    const user = getCurrentUser();
    if (!user) return;
    const unsubscribe = subscribeToNotificationInbox(user.uid, setInboxItems);
    return unsubscribe;
  }, []);

  const handleInboxPress = React.useCallback(
    (item: InboxNotification) => {
      const user = getCurrentUser();
      if (user && !item.read) {
        markNotificationRead(user.uid, item.id).catch(() => {});
      }
      try {
        if (item.matchupJson) {
          const matchup = JSON.parse(item.matchupJson);
          navigate(determineMatchRoute(matchup));
        } else if (item.competitionId) {
          navigate({
            name: 'CompetitionDetails',
            params: { competition: findCompetitionById(item.competitionId) },
          });
        }
      } catch {
        // malformed payload — just mark read, no navigation
      }
    },
    [navigate]
  );

  // Resolve reminder matchups across persisted snapshots, live/upcoming caches, and highlights
  const reminderMatches: DiscoverMatchup[] = React.useMemo(() => {
    const ids = profile.matchReminderIds || [];
    if (ids.length === 0) return [];

    const cachedLive = streamingApiService.getCachedLiveMatches();

    return ids
      .map(id => {
        if (profile.matchRemindersMeta?.[id]) return profile.matchRemindersMeta[id];
        const liveMatch = cachedLive.find(m => m.id === id);
        if (liveMatch) return streamingApiService.convertLiveMatchToMatchup(liveMatch);
        return UPCOMING_HIGHLIGHTS.find(m => m.id === id) || null;
      })
      .filter((m): m is DiscoverMatchup => Boolean(m));
  }, [profile.matchReminderIds, profile.matchRemindersMeta]);

  return (
    <View style={styles.root}>
      {/* Top App Bar */}
      <SecondaryScreenHeader
        title="Notifications"
        subtitle={`${reminderMatches.length} Active Kickoff ${reminderMatches.length === 1 ? 'Alert' : 'Alerts'}`}
        rightAction={{
          icon: BellRing,
          onPress: () => {},
          active: reminderMatches.length > 0,
          activeColor: '#7952FC',
          badge: reminderMatches.length,
          accessibilityLabel: 'Kickoff alerts',
        }}
      />

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.sectionHeaderTitle}>Notifications</Text>
        {inboxItems.length > 0 ? (
          <View style={{ marginBottom: 22 }}>
            {inboxItems.map(item => {
              const ItemIcon = NOTIFICATION_ICON[item.type] || Bell;
              return (
                <TouchableOpacity
                  key={item.id}
                  activeOpacity={0.8}
                  style={[styles.inboxRow, !item.read && styles.inboxRowUnread]}
                  onPress={() => handleInboxPress(item)}
                >
                  <View style={styles.bellIconBox}>
                    <ItemIcon size={19} color="#7952FC" strokeWidth={2.2} />
                  </View>
                  <View style={styles.metaBox}>
                    <Text style={styles.fixtureLabel} numberOfLines={1}>
                      {item.title}
                    </Text>
                    <Text style={styles.inboxBody} numberOfLines={2}>
                      {item.body}
                    </Text>
                    <Text style={styles.timeLabel}>{formatRelativeTime(item.createdAt)}</Text>
                  </View>
                  {!item.read && <View style={styles.unreadDot} />}
                </TouchableOpacity>
              );
            })}
          </View>
        ) : (
          <Text style={styles.noInboxText}>No notifications yet.</Text>
        )}

        <Text style={[styles.sectionHeaderTitle, { marginTop: 4 }]}>Active Kickoff Alerts</Text>

        {reminderMatches.length > 0 ? (
          reminderMatches.map(match => (
            <TouchableOpacity
              key={match.id}
              activeOpacity={0.8}
              style={styles.reminderCard}
              onPress={() => navigateToMatch(navigate, match)}
            >
              <View style={styles.bellIconBox}>
                <BellRing size={20} color="#7952FC" strokeWidth={2.4} />
              </View>

              <View style={styles.metaBox}>
                <Text style={styles.compLabel}>{match.competition}</Text>
                <Text style={styles.fixtureLabel} numberOfLines={1}>
                  {match.homeTeam.name} vs {match.awayTeam.name}
                </Text>
                <Text style={styles.timeLabel}>
                  {[match.kickoffDate, (match.kickoffTime || '').replace(/\s*\(EAT\)/i, '').trim()]
                    .filter(Boolean)
                    .join(' • ')}
                </Text>
              </View>

              <TouchableOpacity
                activeOpacity={0.7}
                style={styles.removeBtn}
                onPress={e => {
                  e.stopPropagation();
                  toggleMatchReminder(match);
                }}
              >
                <Trash2 size={16} color="#A098B5" strokeWidth={2} />
              </TouchableOpacity>
            </TouchableOpacity>
          ))
        ) : (
          <AppEmptyState
            variant="notifications"
            title="No Active Match Alerts"
            subtitle="You haven't set kickoff reminders for any matches yet. Tap the bell on any upcoming match to get notified before kickoff."
            actionLabel="Explore Upcoming Matches"
            ActionIcon={Sparkles}
            onAction={() => {
              goBack();
              switchTab('Discover');
            }}
          />
        )}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0E0D14',
  },
  header: {
    height: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    backgroundColor: '#1E1730',
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#2A2045',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  headerTitleBox: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  badgeCount: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: '#7952FC',
  },
  badgeCountText: {
    fontSize: 12,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 24,
  },
  sectionHeaderTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#A098B5',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 12,
  },
  reminderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E1730',
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
  },
  bellIconBox: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: '#2A2045',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  metaBox: {
    flex: 1,
    marginRight: 8,
  },
  compLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#7952FC',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  fixtureLabel: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  timeLabel: {
    fontSize: 11,
    color: '#A098B5',
  },
  inboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1E1730',
    borderRadius: 16,
    padding: 14,
    marginBottom: 10,
  },
  inboxRowUnread: {
    backgroundColor: '#211A3A',
  },
  inboxBody: {
    fontSize: 12.5,
    color: '#A098B5',
    marginBottom: 2,
    lineHeight: 17,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#7952FC',
    marginLeft: 6,
  },
  noInboxText: {
    fontSize: 13,
    color: '#6D6A87',
    marginBottom: 22,
  },
  removeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#2A2045',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyStateContainer: {
    marginTop: 40,
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  emptyIconCircle: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: '#1E1730',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 13,
    color: '#A098B5',
    textAlign: 'center',
    lineHeight: 19,
    marginBottom: 20,
  },
  discoverBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#7952FC',
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 14,
  },
  discoverBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});
