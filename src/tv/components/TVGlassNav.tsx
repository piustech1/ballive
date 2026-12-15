import React, { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { BlurView } from 'expo-blur';
import { Home, Compass, Newspaper, User } from 'lucide-react-native';
import { BalliveWordmark } from '../../components/common/BalliveWordmark';
import { TabDestination } from '../../components/navigation/BottomNavigation';
import { TVFocusable } from './TVFocusable';
import { TVGlass } from '../theme/tvTheme';

interface TVGlassNavProps {
  activeTab: TabDestination;
  onSelectTab: (tab: TabDestination) => void;
}

const NAV_ITEMS: Array<{ key: TabDestination; icon: typeof Home }> = [
  { key: 'Home', icon: Home },
  { key: 'Discover', icon: Compass },
  { key: 'News', icon: Newspaper },
  { key: 'Profile', icon: User },
];

/**
 * Option C from the design review: wordmark left, floating glass pill bar right — the exact
 * logo-left/controls-right rhythm of the mobile Header, confirmed as the direction to build.
 */
export const TVGlassNav: React.FC<TVGlassNavProps> = ({ activeTab, onSelectTab }) => {
  // Claims real D-pad focus exactly once per mount (Home, by default) — Android has nothing to
  // move focus away FROM otherwise. `hasTVPreferredFocus` calls View.requestFocus() from inside
  // the native prop setter, which can fire before the view is actually attached to the window —
  // a plain Android requestFocus() silently no-ops in that case. Starting false and flipping true
  // one tick later guarantees the view is attached by the time the real request fires; flipping
  // back off after that stops later re-renders (e.g. Home's 25s match-data poll) from re-issuing
  // the claim and yanking focus back once the user has moved elsewhere.
  const [claimInitialFocus, setClaimInitialFocus] = useState(false);
  useEffect(() => {
    const onTimer = setTimeout(() => setClaimInitialFocus(true), 150);
    const offTimer = setTimeout(() => setClaimInitialFocus(false), 600);
    return () => {
      clearTimeout(onTimer);
      clearTimeout(offTimer);
    };
  }, []);

  return (
    <View style={styles.row} pointerEvents="box-none">
      <BalliveWordmark width={150} />
      <View style={styles.barWrap}>
        <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFillObject} />
        <View style={styles.barTint} pointerEvents="none" />
        {NAV_ITEMS.map(item => {
          const Icon = item.icon;
          const isActive = activeTab === item.key;
          return (
            <TVFocusable
              key={item.key}
              style={[styles.gitem, isActive && styles.gitemActive]}
              focusedStyle={styles.gitemFocused}
              hasTVPreferredFocus={claimInitialFocus && item.key === 'Home'}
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
};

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
