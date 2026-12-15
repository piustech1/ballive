import React from 'react';
import { View, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
import { Home, Newspaper, User } from 'lucide-react-native';
import { BalliveWordmark } from '../../components/common/BalliveWordmark';
import { TabDestination } from '../../components/navigation/BottomNavigation';
import { TVFocusable } from './TVFocusable';
import { TVGlass } from '../theme/tvTheme';

interface TVGlassNavProps {
  activeTab: TabDestination;
  onSelectTab: (tab: TabDestination) => void;
  /** Index into NAV_ITEMS currently held by the JS D-pad virtual focus system, or null when
   * focus is elsewhere on the page. Core RN never reports native focus changes back to JS, so
   * this controlled prop — not native onFocus/onBlur — is what drives the visible highlight. */
  focusedIndex?: number | null;
}

// Discover deliberately has no TV entry point — the Categories section on Home already
// does that job, and a TV session is for browsing live/upcoming matches and streaming,
// not phone-style exploration.
export const NAV_ITEMS: Array<{ key: TabDestination; icon: typeof Home }> = [
  { key: 'Home', icon: Home },
  { key: 'News', icon: Newspaper },
  { key: 'Profile', icon: User },
];

/**
 * Option C from the design review: wordmark left, floating glass pill bar right — the exact
 * logo-left/controls-right rhythm of the mobile Header, confirmed as the direction to build.
 */
// Every TV screen that embeds this nav bar keeps its own D-pad section/item index as state on
// itself (there's no native focus event to react to instead - see TVFocusable), which means the
// whole screen re-renders on every single key press, anywhere on the screen, not just ones that
// touch the nav bar. Without memo, that re-renders this BlurView on every press too - wrapping it
// here stops that unless activeTab/onSelectTab/focusedIndex actually changed.
export const TVGlassNav: React.FC<TVGlassNavProps> = React.memo(({ activeTab, onSelectTab, focusedIndex = null }) => {
  return (
    <View style={styles.row} pointerEvents="box-none">
      <BalliveWordmark width={150} />
      <View style={styles.barWrap}>
        <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFillObject} />
        <View style={styles.barTint} pointerEvents="none" />
        {NAV_ITEMS.map((item, index) => {
          const Icon = item.icon;
          const isActive = activeTab === item.key;
          return (
            <TVFocusable
              key={item.key}
              style={[styles.gitem, isActive && styles.gitemActive]}
              focusedStyle={styles.gitemFocused}
              focused={focusedIndex === index}
              onPress={() => onSelectTab(item.key)}
              accessibilityRole="button"
              accessibilityLabel={item.key}
            >
              <Icon size={24} color={isActive ? '#FFFFFF' : 'rgba(255,255,255,0.88)'} strokeWidth={2.2} />
            </TVFocusable>
          );
        })}
      </View>
    </View>
  );
});

const PILL_SIZE = 52;

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  barWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 6,
    borderRadius: 999,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: TVGlass.border,
  },
  barTint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: TVGlass.background,
  },
  gitem: {
    width: PILL_SIZE,
    height: PILL_SIZE,
    borderRadius: PILL_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gitemActive: {
    backgroundColor: TVGlass.activeBackground,
  },
  gitemFocused: {
    borderRadius: PILL_SIZE / 2,
  },
});

export default TVGlassNav;
