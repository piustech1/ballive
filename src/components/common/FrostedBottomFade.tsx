import React from 'react';
import {
  View,
  Image,
  Animated,
  StyleSheet,
  ImageSourcePropType,
  StyleProp,
  ViewStyle,
  ImageStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Colors from '../../theme/colors';

export interface FrostedBottomFadeProps {
  /** Primary image source aligned with the header container */
  source?: ImageSourcePropType | null;
  /** Optional crossfading foreground image source (used with CurvedHeaderPlayerBackground) */
  secondarySource?: ImageSourcePropType | null;
  /** Animated or numeric opacity for secondarySource */
  secondaryOpacity?: Animated.AnimatedInterpolation<number> | number;
  /** Base opacity matching the underlying image (default: 1) */
  imageOpacity?: number;
  /** Layout width of parent header container */
  containerWidth?: number;
  /** Layout height of parent header container */
  containerHeight?: number;
  /** Bottom proportion covered by the progressive frost & fade (default: 0.42) */
  fadeFraction?: number;
  /** Minimum height in dp for compact headers like SecondaryScreenHeader (default: 34) */
  minFadeHeight?: number;
  /** Exact background color at bottom edge (default: Colors.background / #0E0D14) */
  destinationColor?: string;
  /** Atmospheric frosted glass wash tint blended mid-transition */
  frostTintColor?: string;
  /** First progressive blur radius */
  midBlurRadius?: number;
  /** Stronger lower blur radius */
  deepBlurRadius?: number;
  /** Controls exponential opacity ramp density */
  strength?: 'subtle' | 'standard' | 'strong';
  /** Optional resizeMode when matching contain or cover layers */
  resizeMode?: 'cover' | 'contain';
  /** Optional custom box style */
  style?: StyleProp<ViewStyle>;
  /** Optional image style */
  imageStyle?: StyleProp<ImageStyle>;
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
 * Shared progressive frosted bottom transition overlay.
 *
 * Keeps upper and mid header imagery sharp and vivid while progressively blurring
 * and fading the lower edge cleanly into the underlying screen surface (`#0E0D14`)
 * with zero hard horizontal or curved cutoff seams.
 */
export const FrostedBottomFade: React.FC<FrostedBottomFadeProps> = ({
  source,
  secondarySource,
  secondaryOpacity = 0,
  imageOpacity = 1,
  containerWidth = 0,
  containerHeight = 0,
  fadeFraction = 0.42,
  minFadeHeight = 34,
  destinationColor = Colors.background || '#0E0D14',
  frostTintColor = 'rgba(26, 20, 46, 0.34)',
  midBlurRadius = 8,
  deepBlurRadius = 18,
  strength = 'standard',
  resizeMode = 'cover',
  style,
  imageStyle,
}) => {
  const tuple = hexToRgbTuple(destinationColor);
  const clampedFraction = Math.min(0.65, Math.max(0.24, fadeFraction));
  const computedFadeHeight =
    containerHeight > 0
      ? Math.min(containerHeight, Math.max(minFadeHeight, Math.round(containerHeight * clampedFraction)))
      : 0;
  const midStageHeight = computedFadeHeight;
  const deepStageHeight = Math.round(computedFadeHeight * 0.56);

  const canRenderAlignedBlur = Boolean(source && containerWidth > 0 && containerHeight > 0);

  const stopAlphas: [number, number, number, number, number, number] =
    strength === 'subtle'
      ? [0, 0.1, 0.32, 0.64, 0.9, 1]
      : strength === 'strong'
      ? [0, 0.24, 0.56, 0.84, 0.96, 1]
      : [0, 0.16, 0.44, 0.76, 0.94, 1];

  const renderBlurredSlice = (sliceHeight: number, blurValue: number, sliceOpacity: number) => {
    if (!canRenderAlignedBlur || !source || sliceHeight <= 0) return null;

    return (
      <View
        style={[styles.sliceClip, { height: sliceHeight, opacity: sliceOpacity }]}
        pointerEvents="none"
      >
        <Image
          source={source}
          blurRadius={blurValue}
          resizeMode={resizeMode}
          style={[
            styles.alignedImage,
            {
              width: containerWidth,
              height: containerHeight,
              opacity: imageOpacity,
            },
            imageStyle,
          ]}
        />
        {secondarySource ? (
          <Animated.Image
            source={secondarySource}
            blurRadius={blurValue}
            resizeMode={resizeMode}
            style={[
              styles.alignedImage,
              {
                width: containerWidth,
                height: containerHeight,
                opacity: secondaryOpacity,
              },
              imageStyle,
            ]}
          />
        ) : null}
      </View>
    );
  };

  const zoneStyle =
    computedFadeHeight > 0
      ? { height: computedFadeHeight }
      : { height: `${Math.round(clampedFraction * 100)}%` as `${number}%` };

  return (
    <View style={[styles.fadeZone, zoneStyle, style]} pointerEvents="none">
      {/* Stage 1 & Stage 2 progressive optical frost aligned 1:1 with parent photo */}
      {renderBlurredSlice(midStageHeight, midBlurRadius, 0.58)}
      {renderBlurredSlice(deepStageHeight, deepBlurRadius, 0.9)}

      {/* Subtle frosted milk/atmosphere veil peaking in mid-transition */}
      <LinearGradient
        colors={['transparent', frostTintColor, 'rgba(14, 13, 20, 0.18)', 'transparent']}
        locations={[0, 0.36, 0.68, 0.95]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />

      {/* Smooth multi-stop exponential dissolve into solid page surface */}
      <LinearGradient
        colors={[
          rgbaFromTuple(tuple, stopAlphas[0]),
          rgbaFromTuple(tuple, stopAlphas[1]),
          rgbaFromTuple(tuple, stopAlphas[2]),
          rgbaFromTuple(tuple, stopAlphas[3]),
          rgbaFromTuple(tuple, stopAlphas[4]),
          destinationColor,
        ]}
        locations={[0, 0.22, 0.45, 0.7, 0.88, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  fadeZone: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 4,
    overflow: 'hidden',
  },
  sliceClip: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  alignedImage: {
    position: 'absolute',
    left: 0,
    bottom: 0,
  },
});

export default FrostedBottomFade;
