import React from 'react';
import { View, Text, StyleSheet, Linking } from 'react-native';
import { TVGlassNav } from '../components/TVGlassNav';
import { TVFocusable } from '../components/TVFocusable';
import { TVType, TV_SAFE_MARGIN } from '../theme/tvTheme';
import Colors from '../../theme/colors';
import { TabDestination } from '../../components/navigation/BottomNavigation';
import { useProfile } from '../../hooks/useProfile';
import { useAppNavigationActions } from '../../navigation/NavigationContext';
import { getCurrentUser, logout } from '../../services/authService';

interface TVProfileScreenProps {
  activeTab: TabDestination;
  onSelectTab: (tab: TabDestination) => void;
}

export const TVProfileScreen: React.FC<TVProfileScreenProps> = ({ activeTab, onSelectTab }) => {
  const { profile } = useProfile();
  const { navigate } = useAppNavigationActions();
  const user = getCurrentUser();
  const initials = (profile.displayName || 'Football Fan')
    .split(' ')
    .map(w => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <View style={styles.container}>
      <View style={styles.navRow}>
        <TVGlassNav activeTab={activeTab} onSelectTab={onSelectTab} />
      </View>

      <View style={styles.body}>
        <View style={styles.identityRow}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View>
            <Text style={styles.name}>{profile.displayName || 'Football Fan'}</Text>
            <Text style={styles.memberTag}>BALLIVE MEMBER{user?.email ? ` · ${user.email}` : ''}</Text>
          </View>
        </View>

        <Text style={styles.sectionLabel}>MY SPORTS</Text>
        <View style={styles.statsRow}>
          <TVFocusable style={styles.statTile} focusedStyle={styles.statTileFocused}>
            <Text style={styles.statLabel}>Followed Teams</Text>
            <View style={styles.statPill}><Text style={styles.statPillText}>{profile.followedTeamIds.length}</Text></View>
          </TVFocusable>
          <TVFocusable style={styles.statTile} focusedStyle={styles.statTileFocused}>
            <Text style={styles.statLabel}>Followed Competitions</Text>
            <View style={styles.statPill}><Text style={styles.statPillText}>{profile.followedLeagueIds.length}</Text></View>
          </TVFocusable>
          <TVFocusable style={styles.statTile} focusedStyle={styles.statTileFocused}>
            <Text style={styles.statLabel}>Match Reminders</Text>
            <View style={styles.statPill}><Text style={styles.statPillText}>{profile.matchReminderIds.length}</Text></View>
          </TVFocusable>
          <TVFocusable
            style={styles.statTile}
            focusedStyle={styles.statTileFocused}
            onPress={() => navigate({ name: 'Notifications' })}
            accessibilityRole="button"
          >
            <Text style={styles.statLabel}>Notifications</Text>
          </TVFocusable>
        </View>

        <Text style={styles.sectionLabel}>ACCOUNT</Text>
        <View style={styles.statsRow}>
          <TVFocusable
            style={[styles.statTile, { flex: 0.6 }]}
            focusedStyle={styles.statTileFocused}
            onPress={() => logout().catch(() => {})}
            accessibilityRole="button"
          >
            <Text style={[styles.statLabel, { color: '#FF8A8A' }]}>Log Out</Text>
          </TVFocusable>
          <TVFocusable
            style={[styles.statTile, { flex: 1.4, backgroundColor: '#1FB155' }]}
            focusedStyle={styles.statTileFocused}
            onPress={() => Linking.openURL('https://chat.whatsapp.com/').catch(() => {})}
            accessibilityRole="button"
          >
            <Text style={styles.statLabel}>WhatsApp Community</Text>
          </TVFocusable>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  navRow: {
    paddingHorizontal: TV_SAFE_MARGIN,
    paddingTop: TV_SAFE_MARGIN * 0.6,
    paddingBottom: 32,
  },
  body: {
    paddingHorizontal: TV_SAFE_MARGIN,
  },
  identityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 20,
    marginBottom: 36,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: Colors.categoryChampionsLeague,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: TVType.title,
    fontWeight: '800',
    color: '#1a0f00',
  },
  name: {
    fontSize: TVType.title,
    fontWeight: '800',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  memberTag: {
    fontSize: TVType.caption,
    fontWeight: '700',
    color: Colors.categoryPremierLeague,
  },
  sectionLabel: {
    fontSize: TVType.micro,
    fontWeight: '700',
    letterSpacing: 1,
    color: Colors.textMuted,
    marginBottom: 14,
  },
  statsRow: {
    flexDirection: 'row',
    gap: 14,
    marginBottom: 32,
  },
  statTile: {
    flex: 1,
    backgroundColor: Colors.surfaceCard,
    borderRadius: 12,
    padding: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 64,
  },
  statTileFocused: {
    borderRadius: 12,
  },
  statLabel: {
    fontSize: TVType.caption,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  statPill: {
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  statPillText: {
    fontSize: TVType.caption,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

export default TVProfileScreen;
