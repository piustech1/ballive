import React from 'react';
import { View, Image, StyleSheet, ImageSourcePropType } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Colors from '../../theme/colors';

interface TVFrostedHeaderProps {
  source: ImageSourcePropType;
  heightPercent?: number;
  children?: React.ReactNode;
}

/**
 * TV port of CurvedHeaderPlayerBackground + FrostedBottomFade: the hero photo sits edge-to-edge
 * at the very top of the frame (no safe-area padding holding it back), a left-to-right scrim
 * keeps the left-anchored content legible while the right side of the photo stays sharp, and a
 * 9-stop smoothstep gradient dissolves the bottom of the image into the solid page background —
 * the same math as FrostedBottomFade.tsx, not an approximation.
 */
export const TVFrostedHeader: React.FC<TVFrostedHeaderProps> = ({ source, heightPercent = 38, children }) => {
  return (
    <View style={[styles.container, { height: `${heightPercent}%` }]}>
      <Image source={source} style={StyleSheet.absoluteFillObject} resizeMode="cover" />

      <LinearGradient
        colors={[
          'rgba(14, 13, 20, 0.86)',
          'rgba(22, 18, 36, 0.54)',
          'rgba(22, 18, 36, 0.12)',
          'transparent',
        ]}
        locations={[0, 0.28, 0.58, 0.9]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={StyleSheet.absoluteFillObject}
        pointerEvents="none"
      />

      <LinearGradient
        colors={['rgba(14, 13, 20, 0.34)', 'rgba(14, 13, 20, 0.08)', 'transparent']}
        locations={[0, 0.2, 0.46]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={styles.topFeather}
        pointerEvents="none"
      />

      <LinearGradient
        colors={[
          'rgba(14, 13, 20, 0)',
          'rgba(14, 13, 20, 0.03)',
          'rgba(14, 13, 20, 0.11)',
          'rgba(14, 13, 20, 0.26)',
          'rgba(14, 13, 20, 0.48)',
          'rgba(14, 13, 20, 0.71)',
          'rgba(14, 13, 20, 0.89)',
          'rgba(14, 13, 20, 0.97)',
          Colors.background,
        ]}
        locations={[0, 0.12, 0.25, 0.4, 0.55, 0.7, 0.84, 0.93, 1]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={styles.frostFade}
        pointerEvents="none"
      />

      <View style={styles.content} pointerEvents="box-none">
        {children}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    overflow: 'hidden',
  },
  topFeather: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '46%',
  },
  frostFade: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '60%',
  },
  content: {
    ...StyleSheet.absoluteFillObject,
  },
});

export default TVFrostedHeader;
