import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Animated,
  Easing,
  useWindowDimensions,
} from 'react-native';
import Svg, { Circle, Path, Rect, Line } from 'react-native-svg';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BalliveBrandMark } from './BrandIcons';

interface BrandedSplashScreenProps {
  /** Real startup hydration progress normalized from 0 to 1 */
  progress: number;
  /** Whether core startup services and root screen have finished hydrating */
  isReady: boolean;
  /** Invoked once the goal-completion beat and exit fade finish */
  onComplete: () => void;
}

const SoccerBallVector: React.FC<{ size?: number }> = ({ size = 26 }) => (
  <Svg width={size} height={size} viewBox="0 0 32 32" fill="none">
    <Circle cx="16" cy="16" r="14.5" fill="#F8F7FF" stroke="#7952FC" strokeWidth="1.8" />
    {/* Center pentagon */}
    <Path
      d="M16 10.2L21.1 13.9L19.1 19.8H12.9L10.9 13.9L16 10.2Z"
      fill="#1A1330"
    />
    {/* Seam lines radiating to panel vertices */}
    <Path
      d="M16 10.2V3.8M21.1 13.9L27.4 11.4M19.1 19.8L23.5 26.2M12.9 19.8L8.5 26.2M10.9 13.9L4.6 11.4"
      stroke="#1A1330"
      strokeWidth="1.5"
      strokeLinecap="round"
    />
    {/* Subtle edge panels */}
    <Path d="M13 3.2L16 4.4L19 3.2" stroke="#7952FC" strokeWidth="1.6" strokeLinecap="round" />
    <Path d="M27.8 11.4L29.2 15.2" stroke="#7952FC" strokeWidth="1.6" strokeLinecap="round" />
    <Path d="M4.2 11.4L2.8 15.2" stroke="#7952FC" strokeWidth="1.6" strokeLinecap="round" />
  </Svg>
);

const GoalNetVector: React.FC<{ scored: boolean }> = ({ scored }) => (
  <Svg width="42" height="38" viewBox="0 0 42 38" fill="none">
    {/* Soft interior net backdrop */}
    <Path
      d="M8 7L31 4C33.8 3.7 36 5.9 36 8.7V29.5C36 31.8 34.1 33.6 31.8 33.6H8V7Z"
      fill={scored ? 'rgba(121, 82, 252, 0.28)' : 'rgba(35, 27, 56, 0.85)'}
    />
    {/* Net mesh lines */}
    <Line x1="15" y1="6.4" x2="15" y2="33.5" stroke={scored ? '#C4B5FD' : '#7C6FA6'} strokeWidth="1" opacity={0.65} />
    <Line x1="22" y1="5.4" x2="22" y2="33.5" stroke={scored ? '#C4B5FD' : '#7C6FA6'} strokeWidth="1" opacity={0.65} />
    <Line x1="29" y1="4.5" x2="29" y2="33.5" stroke={scored ? '#C4B5FD' : '#7C6FA6'} strokeWidth="1" opacity={0.65} />
    <Line x1="8" y1="14" x2="35.5" y2="12.8" stroke={scored ? '#C4B5FD' : '#7C6FA6'} strokeWidth="1" opacity={0.6} />
    <Line x1="8" y1="21" x2="35.5" y2="20.4" stroke={scored ? '#C4B5FD' : '#7C6FA6'} strokeWidth="1" opacity={0.6} />
    <Line x1="8" y1="28" x2="35.5" y2="27.8" stroke={scored ? '#C4B5FD' : '#7C6FA6'} strokeWidth="1" opacity={0.6} />
    {/* Back frame */}
    <Path
      d="M8 7L31.4 4.2C34 3.9 36 5.9 36 8.5V30C36 32 34.4 33.6 32.4 33.6H8"
      stroke={scored ? '#A58BFC' : '#53457A'}
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    {/* Front goal post & crossbar */}
    <Path
      d="M8 34V6.5C8 5.6 8.7 5 9.6 5H12"
      stroke="#ECE9FA"
      strokeWidth="2.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Goal-line base anchor */}
    <Rect x="6" y="32.5" width="7" height="3" rx="1.5" fill="#7952FC" />
  </Svg>
);

export const BrandedSplashScreen: React.FC<BrandedSplashScreenProps> = ({
  progress,
  isReady,
  onComplete,
}) => {
  const { width: windowWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  const [hasScored, setHasScored] = useState(false);
  const [statusLabel, setStatusLabel] = useState('Preparing matchday...');
  const [percentText, setPercentText] = useState(0);

  const trackWidth = useMemo(() => Math.min(Math.max(windowWidth - 76, 220), 276), [windowWidth]);
  const ballSize = 26;
  const goalWidth = 42;
  const ballTravelDistance = Math.max(trackWidth - goalWidth * 0.58 - ballSize * 0.5, 130);
  const trailMaxWidth = ballTravelDistance + ballSize * 0.5;

  // Entrance & persistent progress drivers (all native driver friendly!)
  const enterAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const goalPulseAnim = useRef(new Animated.Value(1)).current;
  const exitOpacityAnim = useRef(new Animated.Value(1)).current;
  const exitScaleAnim = useRef(new Animated.Value(1)).current;

  const [hasReachedGoal, setHasReachedGoal] = useState(false);
  const [minVisualElapsed, setMinVisualElapsed] = useState(false);

  const isExitingRef = useRef(false);
  const hasFinishedAnimRef = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  // Track visual percentage readout smoothly
  useEffect(() => {
    const id = progressAnim.addListener(({ value }) => {
      const clamped = Math.max(0, Math.min(1, value));
      setPercentText(Math.round(clamped * 100));
      if (clamped >= 0.97) {
        setStatusLabel('Ready for kickoff');
      } else if (clamped >= 0.65) {
        setStatusLabel('Syncing live streams...');
      } else if (clamped >= 0.3) {
        setStatusLabel('Loading leagues & crests...');
      } else {
        setStatusLabel('Preparing matchday...');
      }
    });
    return () => progressAnim.removeListener(id);
  }, [progressAnim]);

  // Entrance reveal + minimum display beat so cold start feels deliberate, never flickery
  useEffect(() => {
    Animated.timing(enterAnim, {
      toValue: 1,
      duration: 380,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    const minBeatTimer = setTimeout(() => {
      setMinVisualElapsed(true);
    }, 680);

    return () => clearTimeout(minBeatTimer);
  }, [enterAnim]);

  // Animate progress smoothly toward normalized startup milestone (or 1 when isReady)
  useEffect(() => {
    const targetProgress = isReady ? 1 : Math.max(0.08, Math.min(0.92, progress));
    const duration = isReady ? 520 : 280;

    Animated.timing(progressAnim, {
      toValue: targetProgress,
      duration,
      easing: isReady ? Easing.out(Easing.cubic) : Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished && isReady && !hasFinishedAnimRef.current) {
        hasFinishedAnimRef.current = true;
        setHasScored(true);

        Animated.sequence([
          Animated.timing(goalPulseAnim, {
            toValue: 1.14,
            duration: 130,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(goalPulseAnim, {
            toValue: 1,
            duration: 160,
            easing: Easing.inOut(Easing.quad),
            useNativeDriver: true,
          }),
        ]).start(() => {
          setHasReachedGoal(true);
        });
      }
    });
  }, [progress, isReady, progressAnim, goalPulseAnim]);

  // Trigger clean exit fade once BOTH goal animation and minimum visual beat finish
  useEffect(() => {
    if (!hasReachedGoal || !minVisualElapsed || isExitingRef.current) return;
    isExitingRef.current = true;

    Animated.parallel([
      Animated.timing(exitOpacityAnim, {
        toValue: 0,
        duration: 280,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.timing(exitScaleAnim, {
        toValue: 1.03,
        duration: 280,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(() => {
      onCompleteRef.current();
    });
  }, [hasReachedGoal, minVisualElapsed, exitOpacityAnim, exitScaleAnim]);

  const ballTranslateX = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, ballTravelDistance],
  });

  const ballTranslateY = progressAnim.interpolate({
    inputRange: [0, 0.16, 0.34, 0.52, 0.7, 0.88, 1],
    outputRange: [0, -3.5, 0, -3, 0, -6.5, -1.5],
  });

  const ballRotate = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '540deg'],
  });

  const trailTranslateX = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-trailMaxWidth, 0],
  });

  const logoScale = enterAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.92, 1],
  });

  const bottomSafe = insets.bottom > 0 ? insets.bottom + 14 : 26;

  return (
    <Animated.View
      pointerEvents={hasScored ? 'none' : 'auto'}
      style={[
        styles.overlay,
        {
          opacity: exitOpacityAnim,
          transform: [{ scale: exitScaleAnim }],
        },
      ]}
    >
      {/* Subtle dark stadium aura */}
      <View style={styles.auraRingOuter} pointerEvents="none" />
      <View style={styles.auraRingInner} pointerEvents="none" />

      {/* Center Hero Brand Identity */}
      <Animated.View
        style={[
          styles.heroCluster,
          {
            opacity: enterAnim,
            transform: [{ scale: logoScale }],
          },
        ]}
      >
        <View style={styles.brandMarkWrap}>
          <BalliveBrandMark size={88} primaryColor="#7952FC" />
        </View>
        <Text style={styles.wordmark}>BALLIVE</Text>
        <Text style={styles.tagline}>LIVE SPORTS STREAMING</Text>
      </Animated.View>

      {/* Bottom Football-to-Goal Progress Track */}
      <Animated.View
        style={[
          styles.progressSection,
          {
            paddingBottom: bottomSafe,
            opacity: enterAnim,
          },
        ]}
      >
        <View style={[styles.pitchTrackRow, { width: trackWidth }]}>
          {/* Pitch lane & turf markings */}
          <View style={[styles.pitchRail, { width: trailMaxWidth }]}>
            <Animated.View
              style={[
                styles.pitchFillBar,
                {
                  width: trailMaxWidth,
                  transform: [{ translateX: trailTranslateX }],
                },
              ]}
            />
          </View>

          {/* Midfield tick */}
          <View style={[styles.midfieldTick, { left: trailMaxWidth * 0.5 }]} />

          {/* Rolling / kicked football */}
          <Animated.View
            style={[
              styles.ballContainer,
              {
                transform: [
                  { translateX: ballTranslateX },
                  { translateY: ballTranslateY },
                  { rotate: ballRotate },
                ],
              },
            ]}
          >
            <SoccerBallVector size={ballSize} />
          </Animated.View>

          {/* Goal Net on right */}
          <Animated.View
            style={[
              styles.goalContainer,
              {
                transform: [{ scale: goalPulseAnim }],
              },
            ]}
          >
            <GoalNetVector scored={hasScored} />
          </Animated.View>
        </View>

        <View style={[styles.statusRow, { width: trackWidth }]}>
          <Text style={styles.statusText}>{statusLabel}</Text>
          <Text style={styles.percentText}>{percentText}%</Text>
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  auraRingOuter: {
    position: 'absolute',
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: 'rgba(121, 82, 252, 0.055)',
  },
  auraRingInner: {
    position: 'absolute',
    width: 188,
    height: 188,
    borderRadius: 94,
    backgroundColor: 'rgba(121, 82, 252, 0.085)',
  },
  heroCluster: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 44,
  },
  brandMarkWrap: {
    marginBottom: 20,
    shadowColor: '#7952FC',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 20,
    elevation: 10,
  },
  wordmark: {
    fontSize: 32,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 4.5,
    includeFontPadding: false,
  },
  tagline: {
    marginTop: 7,
    fontSize: 10.5,
    fontWeight: '700',
    color: '#A58BFC',
    letterSpacing: 2.6,
  },
  progressSection: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  pitchTrackRow: {
    height: 44,
    justifyContent: 'flex-end',
    position: 'relative',
  },
  pitchRail: {
    position: 'absolute',
    left: 0,
    bottom: 5,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#1B162C',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#292140',
  },
  pitchFillBar: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: '#7952FC',
  },
  midfieldTick: {
    position: 'absolute',
    bottom: 4,
    width: 1.5,
    height: 8,
    backgroundColor: '#3A2E5C',
    borderRadius: 1,
  },
  ballContainer: {
    position: 'absolute',
    left: 0,
    bottom: 4,
    width: 26,
    height: 26,
    zIndex: 3,
  },
  goalContainer: {
    position: 'absolute',
    right: -2,
    bottom: 1,
    width: 42,
    height: 38,
    zIndex: 2,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  statusText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#8E86A8',
    letterSpacing: 0.2,
  },
  percentText: {
    fontSize: 11.5,
    fontWeight: '800',
    color: '#ECE9FA',
    fontVariant: ['tabular-nums'],
  },
});

export default BrandedSplashScreen;
