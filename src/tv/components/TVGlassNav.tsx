import React from 'react';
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
