import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Linking } from 'react-native';
import { TVGlassNav, NAV_ITEMS } from '../components/TVGlassNav';
import { TVFocusable } from '../components/TVFocusable';
import { TVType, TV_SAFE_MARGIN } from '../theme/tvTheme';
import Colors from '../../theme/colors';
import { TabDestination } from '../../components/navigation/BottomNavigation';
import { useProfile } from '../../hooks/useProfile';
import { useAppNavigationActions } from '../../navigation/NavigationContext';
import { getCurrentUser, logout } from '../../services/authService';
import { subscribeTVKey } from '../tvKeyBus';

interface TVProfileScreenProps {
  activeTab: TabDestination;
  onSelectTab: (tab: TabDestination) => void;
}

type SectionId = 'nav' | 'sports' | 'account';
const SECTIONS: Array<{ id: SectionId; count: number }> = [
  { id: 'nav', count: NAV_ITEMS.length },
  { id: 'sports', count: 4 },
  { id: 'account', count: 2 },
];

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

  // Same JS-driven virtual focus pattern as TVHomeScreen/TVCategoryMatchesScreen — core RN
  // never reports native Android focus changes back to JS, and MainActivity.kt now fully
  // consumes D-pad/select keys before native focus search ever runs, so every TV screen must
  // own this itself or the remote does nothing on it at all.
  const [sectionIdx, setSectionIdx] = useState(0);
  // Defaults to this screen's own nav icon, not always index 0 (Home): a stray repeat 'select'
  // event landing right after mount — observed on-device, selecting the News/Profile icon can
  // briefly process the same press twice — would otherwise replay as "select Home" and instantly
  // bounce the user back out of the tab they just opened. Starting on the active tab's own icon
  // makes that replay a harmless no-op (switchTab already ignores reselecting the active tab).
  const [itemIdx, setItemIdx] = useState(() => Math.max(0, NAV_ITEMS.findIndex(i => i.key === activeTab)));
  const sectionIdxRef = useRef(sectionIdx);
  sectionIdxRef.current = sectionIdx;
  const itemIdxRef = useRef(itemIdx);
  itemIdxRef.current = itemIdx;

  const performSelectRef = useRef<() => void>(() => {});
  performSelectRef.current = () => {
    const section = SECTIONS[sectionIdxRef.current];
    if (!section) return;
    const idx = itemIdxRef.current;
    if (section.id === 'nav') {
      onSelectTab(NAV_ITEMS[idx].key);
    } else if (section.id === 'sports' && idx === 3) {
      navigate({ name: 'Notifications' });
    } else if (section.id === 'account') {
      if (idx === 0) logout().catch(() => {});
      else Linking.openURL('https://chat.whatsapp.com/').catch(() => {});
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
        const count = SECTIONS[sectionIdxRef.current]?.count ?? 1;
        setItemIdx(prev => Math.max(0, Math.min(count - 1, prev + (direction === 'right' ? 1 : -1))));
      } else {
        const next = Math.max(0, Math.min(SECTIONS.length - 1, sectionIdxRef.current + (direction === 'down' ? 1 : -1)));
        setSectionIdx(next);
        setItemIdx(0);
      }
    });
    return unsubscribe;
  }, []);

  const navFocusedIndex = sectionIdx === 0 ? itemIdx : null;
  const sportsFocused = sectionIdx === 1;
  const accountFocused = sectionIdx === 2;

  return (
    <View style={styles.container}>
      <View style={styles.navRow}>
        <TVGlassNav activeTab={activeTab} onSelectTab={onSelectTab} focusedIndex={navFocusedIndex} />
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
          <TVFocusable style={styles.statTile} focusedStyle={styles.statTileFocused} focused={sportsFocused && itemIdx === 0}>
            <Text style={styles.statLabel}>Followed Teams</Text>
            <View style={styles.statPill}><Text style={styles.statPillText}>{profile.followedTeamIds.length}</Text></View>
          </TVFocusable>
          <TVFocusable style={styles.statTile} focusedStyle={styles.statTileFocused} focused={sportsFocused && itemIdx === 1}>
            <Text style={styles.statLabel}>Followed Competitions</Text>
            <View style={styles.statPill}><Text style={styles.statPillText}>{profile.followedLeagueIds.length}</Text></View>
          </TVFocusable>
          <TVFocusable style={styles.statTile} focusedStyle={styles.statTileFocused} focused={sportsFocused && itemIdx === 2}>
            <Text style={styles.statLabel}>Match Reminders</Text>
            <View style={styles.statPill}><Text style={styles.statPillText}>{profile.matchReminderIds.length}</Text></View>
          </TVFocusable>
          <TVFocusable
            style={styles.statTile}
            focusedStyle={styles.statTileFocused}
            focused={sportsFocused && itemIdx === 3}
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
            focused={accountFocused && itemIdx === 0}
            onPress={() => logout().catch(() => {})}
            accessibilityRole="button"
          >
            <Text style={[styles.statLabel, { color: '#FF8A8A' }]}>Log Out</Text>
          </TVFocusable>
          <TVFocusable
            style={[styles.statTile, { flex: 1.4, backgroundColor: '#1FB155' }]}
            focusedStyle={styles.statTileFocused}
            focused={accountFocused && itemIdx === 1}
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
