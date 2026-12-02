import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Image,
  StyleSheet,
  Animated,
  Easing,
  useWindowDimensions,
  BackHandler,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BalliveWordmark } from './BalliveWordmark';

const SPLASH_BACKGROUND = require('../../../assets/launch/splash_background.jpg');

interface BrandedSplashScreenProps {
  /** Real startup hydration progress normalized from 0 to 1 */
  progress: number;
  /** Whether core startup services and first-launch check have finished resolving */
  isReady: boolean;
  /** Invoked once the splash beat and exit transition finish */
  onComplete: () => void;
}

const SoccerBallVector: React.FC<{ size?: number }> = ({ size = 20 }) => (
  <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
    <Circle cx="16" cy="16" r="14.5" fill="#FFFFFF" stroke="#7952FC" strokeWidth="1.6" />
    <Path
      d="M16 10.2L21.1 13.9L19.1 19.8H12.9L10.9 13.9L16 10.2Z"
      fill="#1A1330"
    />
    <Path
      d="M16 10.2V3.8M21.1 13.9L27.4 11.4M19.1 19.8L23.5 26.2M12.9 19.8L8.5 26.2M10.9 13.9L4.6 11.4"
      stroke="#1A1330"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    <Path d="M13 3.2L16 4.4L19 3.2" stroke="#7952FC" strokeWidth="1.5" strokeLinecap="round" />
    <Path d="M27.8 11.4L29.2 15.2" stroke="#7952FC" strokeWidth="1.5" strokeLinecap="round" />
    <Path d="M4.2 11.4L2.8 15.2" stroke="#7952FC" strokeWidth="1.5" strokeLinecap="round" />
  </Svg>
);

export const BrandedSplashScreen: React.FC<BrandedSplashScreenProps> = ({
  progress,
  isReady,
  onComplete,
}) => {
  const { width: windowWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const logoWidth = useMemo(
    () => Math.round(Math.min(Math.max(windowWidth * 0.56, 176), 228)),
    [windowWidth]
  );
  const trackWidth = useMemo(
    () => Math.round(Math.min(Math.max(windowWidth * 0.58, 190), 240)),
    [windowWidth]
  );
  const ballSize = 20;
  const ballTravelDistance = Math.max(trackWidth - ballSize, 140);

  const enterAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0.08)).current;
  const exitOpacityAnim = useRef(new Animated.Value(1)).current;

  const [hasReachedEnd, setHasReachedEnd] = useState(false);
  const [minVisualElapsed, setMinVisualElapsed] = useState(false);

  const isExitingRef = useRef(false);
  const hasCompletedProgressRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  // Consume hardware back press while launch splash is active
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    return () => sub.remove();
  }, []);

  // Gentle entrance + ~2 second branded display beat
  useEffect(() => {
    Animated.timing(enterAnim, {
      toValue: 1,
      duration: 340,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    const minBeatTimer = setTimeout(() => {
      setMinVisualElapsed(true);
    }, 1880);

    return () => clearTimeout(minBeatTimer);
  }, [enterAnim]);

  // Smoothly animate football-on-track indicator alongside startup hydration & visual beat
  useEffect(() => {
    const targetProgress = isReady ? 1 : Math.max(0.14, Math.min(0.86, progress));
    const duration = isReady ? 1150 : 320;

    Animated.timing(progressAnim, {
      toValue: targetProgress,
      duration,
      easing: isReady ? Easing.out(Easing.cubic) : Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished && isReady && !hasCompletedProgressRef.current) {
        hasCompletedProgressRef.current = true;
        setHasReachedEnd(true);
      }
    });
  }, [progress, isReady, progressAnim]);

  // Smooth crossfade out once BOTH progress completion and ~2s splash beat finish
  useEffect(() => {
    if (!hasReachedEnd || !minVisualElapsed || isExitingRef.current) return;
    isExitingRef.current = true;

    Animated.timing(exitOpacityAnim, {
      toValue: 0,
      duration: 280,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: true,
    }).start(() => {
      onCompleteRef.current();
    });
  }, [hasReachedEnd, minVisualElapsed, exitOpacityAnim]);

  const ballTranslateX = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, ballTravelDistance],
  });

  const ballRotate = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '420deg'],
  });

  const trailTranslateX = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-trackWidth, 0],
  });

  const brandScale = enterAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.95, 1],
  });

  const bottomPadding = Math.max(insets.bottom, 18) + 46;

  return (
    <Animated.View
      pointerEvents={hasReachedEnd && minVisualElapsed ? 'none' : 'auto'}
      style={[
        styles.overlay,
        {
          opacity: exitOpacityAnim,
        },
      ]}
    >
      {/* Full-screen edge-to-edge athletic photography behind transparent status bar */}
      <Image
        source={SPLASH_BACKGROUND}
        style={styles.backgroundImage}
        resizeMode="cover"
        fadeDuration={0}
      />

      {/* Atmospheric vertical vignette preserving player composition & crisp foreground legibility */}
      <LinearGradient
        colors={[
          'rgba(10, 8, 18, 0.24)',
          'rgba(10, 8, 18, 0.42)',
          'rgba(10, 8, 18, 0.88)',
        ]}
        locations={[0, 0.46, 1]}
        style={StyleSheet.absoluteFillObject}
        pointerEvents="none"
      />

      {/* Lower-focal Brand Wordmark & Refined Horizontal Football Progress Indicator */}
      <Animated.View
        style={[
          styles.brandFooterCluster,
          {
            paddingBottom: bottomPadding,
            opacity: enterAnim,
            transform: [{ scale: brandScale }],
          },
        ]}
      >
        <BalliveWordmark width={logoWidth} />

        <View style={[styles.trackOuter, { width: trackWidth }]}>
          {/* Dark sports track with illuminated trailing fill */}
          <View style={[styles.trackRail, { width: trackWidth }]}>
            <Animated.View
              style={[
                styles.trackFill,
                {
                  width: trackWidth,
                  transform: [{ translateX: trailTranslateX }],
                },
              ]}
            />
          </View>

          {/* Moving football smoothly gliding along the illuminated track */}
          <Animated.View
            style={[
              styles.ballWrap,
              {
                transform: [
                  { translateX: ballTranslateX },
                  { rotate: ballRotate },
                ],
              },
            ]}
          >
            <SoccerBallVector size={ballSize} />
          </Animated.View>
        </View>
      </Animated.View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 5000,
    backgroundColor: '#0E0D14',
    justifyContent: 'flex-end',
  },
  backgroundImage: {
    ...StyleSheet.absoluteFillObject,
    width: '100%',
    height: '100%',
  },
  brandFooterCluster: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  trackOuter: {
    height: 24,
    marginTop: 22,
    justifyContent: 'center',
    position: 'relative',
  },
  trackRail: {
    height: 6,
    borderRadius: 999,
    backgroundColor: 'rgba(18, 15, 30, 0.84)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    overflow: 'hidden',
  },
  trackFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: '#7952FC',
  },
  ballWrap: {
    position: 'absolute',
    left: 0,
    top: 2,
    width: 20,
    height: 20,
    shadowColor: '#7952FC',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.55,
    shadowRadius: 6,
    elevation: 5,
  },
});

export default BrandedSplashScreen;
