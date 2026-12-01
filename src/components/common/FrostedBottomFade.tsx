import React from 'react';
import {
  View,
  StyleSheet,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Colors from '../../theme/colors';

export interface FrostedBottomFadeProps {
  /** Bottom proportion covered by the smooth frosted dissolve (default: 0.44) */
  fadeFraction?: number;
  /** Exact page background color at bottom edge (default: Colors.background / #0E0D14) */
  destinationColor?: string;
  /** Optional soft frosted atmospheric veil tint blended mid-transition */
  frostTintColor?: string;
  /** Controls curve density ('subtle' | 'standard' | 'strong') */
  strength?: 'subtle' | 'standard' | 'strong';
  /** Optional custom container style */
  style?: StyleProp<ViewStyle>;
}

function hexToRgbTuple(color: string): [number, number, number] {
  const hex = color.trim();
  if (/^#[0-9a-f]{6}$/i.test(hex)) {
    return [
      parseInt(hex.slice(1, 3), 16),
      parseInt(hex.slice(3, 5), 16),
      parseInt(hex.slice(5, 7), 16),
    ];
  }
  if (/^#[0-9a-f]{3}$/i.test(hex)) {
    return [
      parseInt(hex[1] + hex[1], 16),
      parseInt(hex[2] + hex[2], 16),
      parseInt(hex[3] + hex[3], 16),
    ];
  }
  return [14, 13, 20];
}

function rgbaFromTuple([r, g, b]: [number, number, number], alpha: number): string {
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Single-layer continuous frosted bottom dissolve.
 *
 * Uses pure cubic smoothstep gradients anchored from exact 0.00 alpha at the upper boundary
 * down to solid page background (#0E0D14) at the bottom edge. Never duplicates bitmaps
 * or slices blurred images, eliminating all horizontal step lines and ghosting.
 */
export const FrostedBottomFade: React.FC<FrostedBottomFadeProps> = React.memo(({
  fadeFraction = 0.44,
  destinationColor = Colors.background || '#0E0D14',
  frostTintColor = 'rgba(32, 25, 54, 0.22)',
  strength = 'standard',
  style,
}) => {
  const tuple = hexToRgbTuple(destinationColor);
  const clampedFraction = Math.min(0.65, Math.max(0.24, fadeFraction));
  const zoneHeight: `${number}%` = `${Math.round(clampedFraction * 100)}%`;

  // Exact 0.00 alpha at stop 0 guarantees zero hard boundary line across bright jerseys or crests
  const alphas: number[] =
    strength === 'subtle'
      ? [0, 0.02, 0.08, 0.2, 0.38, 0.62, 0.84, 0.96, 1]
      : strength === 'strong'
      ? [0, 0.04, 0.14, 0.32, 0.56, 0.78, 0.92, 0.98, 1]
      : [0, 0.03, 0.11, 0.26, 0.48, 0.71, 0.89, 0.97, 1];

  return (
    <View style={[styles.fadeZone, { height: zoneHeight }, style]} pointerEvents="none">
      {/* Subtle atmospheric frosted veil peaking gently mid-fade from exact 0 opacity */}
      <LinearGradient
        colors={['rgba(28, 22, 46, 0)', frostTintColor, 'rgba(18, 15, 29, 0.10)', 'rgba(14, 13, 20, 0)']}
        locations={[0, 0.34, 0.68, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Continuous 9-stop smoothstep melt into solid page surface */}
      <LinearGradient
        colors={[
          rgbaFromTuple(tuple, alphas[0]),
          rgbaFromTuple(tuple, alphas[1]),
          rgbaFromTuple(tuple, alphas[2]),
          rgbaFromTuple(tuple, alphas[3]),
          rgbaFromTuple(tuple, alphas[4]),
          rgbaFromTuple(tuple, alphas[5]),
          rgbaFromTuple(tuple, alphas[6]),
          rgbaFromTuple(tuple, alphas[7]),
          destinationColor,
        ]}
        locations={[0, 0.12, 0.25, 0.4, 0.55, 0.7, 0.84, 0.93, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  fadeZone: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 4,
    overflow: 'hidden',
  },
});

export default FrostedBottomFade;
