import React, { useEffect, useRef, useState } from 'react';
import { View, Animated, StyleSheet, ImageSourcePropType, useWindowDimensions, AppState } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Colors from '../../theme/colors';

interface TVFrostedHeaderProps {
  sources: ImageSourcePropType[];
  children?: React.ReactNode;
}

/**
 * TV port of CurvedHeaderPlayerBackground + FrostedBottomFade: the hero photo sits edge-to-edge
 * at the very top of the frame (no safe-area padding holding it back), a left-to-right scrim
 * keeps the left-anchored content legible while the right side of the photo stays sharp, a
 * 9-stop smoothstep gradient dissolves the bottom into the solid page background — the same
 * math as FrostedBottomFade.tsx — and, matching mobile, the artwork itself rotates through the
 * curated pool every 9s with a crossfade rather than sitting on one static image.
 *
 * Fills whatever fixed-height parent box it's given (absoluteFillObject on all four edges) —
 * it must NOT compute its own pixel height from the window, or it renders past its parent's
 * bounds and bleeds behind the rest of the page as a full-screen backdrop.
 */
export const TVFrostedHeader: React.FC<TVFrostedHeaderProps> = ({ sources, children }) => {
  const { width } = useWindowDimensions();
  const [pixelHeight, setPixelHeight] = useState(0);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [prevIndex, setPrevIndex] = useState<number | null>(null);
  const currentIndexRef = useRef(0);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (sources.length <= 1) return;

    let intervalId: ReturnType<typeof setInterval> | null = null;
    const appStateRef = { current: AppState.currentState };

    const start = () => {
      if (intervalId) clearInterval(intervalId);
      intervalId = setInterval(() => {
        const fromIdx = currentIndexRef.current;
        const toIdx = (fromIdx + 1) % sources.length;
        currentIndexRef.current = toIdx;
        setPrevIndex(fromIdx);
        setCurrentIndex(toIdx);
        fadeAnim.setValue(0);
        Animated.timing(fadeAnim, { toValue: 1, duration: 650, useNativeDriver: true }).start(() => {
          setPrevIndex(null);
        });
      }, 9000);
    };

    start();
    const sub = AppState.addEventListener('change', next => {
      appStateRef.current = next;
      if (next === 'active') start();
      else if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
    });

    return () => {
      if (intervalId) clearInterval(intervalId);
      sub.remove();
    };
  }, [sources.length, fadeAnim]);

  const topOpacity = fadeAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });

  return (
    <View
      style={styles.container}
      onLayout={e => setPixelHeight(e.nativeEvent.layout.height)}
    >
      {prevIndex !== null && pixelHeight > 0 && (
        <Animated.Image
          source={sources[prevIndex]}
          style={{ width, height: pixelHeight, position: 'absolute' }}
          resizeMode="cover"
          resizeMethod="resize"
          fadeDuration={0}
        />
      )}
      <Animated.Image
        source={sources[currentIndex]}
        style={[
          { width, height: pixelHeight, position: 'absolute' },
          prevIndex !== null && { opacity: topOpacity },
        ]}
        resizeMode="cover"
        resizeMethod="resize"
        fadeDuration={0}
      />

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
    ...StyleSheet.absoluteFillObject,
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
