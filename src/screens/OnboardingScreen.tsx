import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  Easing,
  BackHandler,
  AppState,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { VideoView, useVideoPlayer } from 'expo-video';
import { ChevronLeft } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BalliveWordmark } from '../components/common/BalliveWordmark';

const ONBOARDING_VIDEO = require('../../assets/launch/onboarding_bg.mp4');

interface OnboardingStepCopy {
  title: string;
  description: string;
  ctaLabel: string;
}

const ONBOARDING_STEPS: [OnboardingStepCopy, OnboardingStepCopy] = [
  {
    title: 'Watch Every\nMatch Live',
    description:
      'Stream Premier League, Champions League, and top global sports in crystal-clear HD.',
    ctaLabel: 'Next',
  },
  {
    title: 'Never Miss\na Kickoff',
    description:
      'Get real-time match alerts, instant highlights, and live scores anywhere.',
    ctaLabel: 'Get Started',
  },
];

interface OnboardingScreenProps {
  /** Invoked once user taps Skip or Get Started to enter the main app */
  onComplete: () => void;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({ onComplete }) => {
  const insets = useSafeAreaInsets();
  const [step, setStep] = useState<0 | 1>(0);

  const isCompletingRef = useRef(false);
  const contentOpacity = useRef(new Animated.Value(1)).current;
  const contentTranslateX = useRef(new Animated.Value(0)).current;

  // Single mounted video player instance reused seamlessly across Screen 1 and Screen 2
  const player = useVideoPlayer(ONBOARDING_VIDEO, p => {
    p.loop = true;
    p.muted = true;
    p.audioMixingMode = 'mixWithOthers';
    p.play();
  });

  // Resume background loop cleanly whenever app returns to foreground
  useEffect(() => {
    const sub = AppState.addEventListener('change', nextState => {
      if (nextState === 'active') {
        try {
          player.muted = true;
          player.loop = true;
          player.play();
        } catch {
          // ignore player transient state
        }
      }
    });
    return () => sub.remove();
  }, [player]);

  const finishOnboarding = useCallback(() => {
    if (isCompletingRef.current) return;
    isCompletingRef.current = true;
    try {
      player.pause();
    } catch {
      // ignore pause errors during unmount
    }
    onComplete();
  }, [onComplete, player]);

  const transitionToStep = useCallback(
    (nextStep: 0 | 1) => {
      if (nextStep === step || isCompletingRef.current) return;
      const direction = nextStep > step ? 1 : -1;

      Animated.parallel([
        Animated.timing(contentOpacity, {
          toValue: 0,
          duration: 140,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(contentTranslateX, {
          toValue: -16 * direction,
          duration: 140,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
      ]).start(() => {
        setStep(nextStep);
        contentTranslateX.setValue(18 * direction);

        Animated.parallel([
          Animated.timing(contentOpacity, {
            toValue: 1,
            duration: 210,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.timing(contentTranslateX, {
            toValue: 0,
            duration: 210,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
        ]).start();
      });
    },
    [step, contentOpacity, contentTranslateX]
  );

  // Android hardware back: step 2 -> step 1; step 1 consumed so user never bypasses onboarding
  useEffect(() => {
    const onBackPress = () => {
      if (step === 1) {
        transitionToStep(0);
        return true;
      }
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => sub.remove();
  }, [step, transitionToStep]);

  const handlePrimaryPress = useCallback(() => {
    if (step === 0) {
      transitionToStep(1);
    } else {
      finishOnboarding();
    }
  }, [step, transitionToStep, finishOnboarding]);

  const currentCopy = ONBOARDING_STEPS[step];
  const safeTop = Math.max(insets.top, 18);
  const safeBottom = Math.max(insets.bottom, 16);

  return (
    <View style={styles.root}>
      {/* Fullscreen borderless looping MP4 background */}
      <VideoView
        player={player}
        style={StyleSheet.absoluteFillObject}
        contentFit="cover"
        nativeControls={false}
        allowsFullscreen={false}
        allowsPictureInPicture={false}
      />

      {/* Atmospheric dark readability gradient scrim above video surface */}
      <LinearGradient
        colors={[
          'rgba(10, 9, 16, 0.56)',
          'rgba(10, 9, 16, 0.14)',
          'rgba(10, 9, 16, 0.72)',
          'rgba(10, 9, 16, 0.94)',
        ]}
        locations={[0, 0.34, 0.72, 1]}
        style={StyleSheet.absoluteFillObject}
        pointerEvents="none"
      />

      {/* Foreground interactive overlay */}
      <View style={styles.overlayContainer} pointerEvents="box-none">
        {/* Top Bar: Step 1 -> Left logo + Skip | Step 2 -> Back '<' + Center logo + Skip */}
        <View style={[styles.topBar, { paddingTop: safeTop + 10 }]}>
          {step === 0 ? (
            <>
              <BalliveWordmark width={104} />
              <TouchableOpacity
                style={styles.skipPill}
                activeOpacity={0.78}
                onPress={finishOnboarding}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel="Skip onboarding"
              >
                <Text style={styles.skipText}>Skip</Text>
              </TouchableOpacity>
            </>
          ) : (
            <>
              <View style={styles.topSideSlot}>
                <TouchableOpacity
                  style={styles.backButton}
                  activeOpacity={0.78}
                  onPress={() => transitionToStep(0)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessibilityRole="button"
                  accessibilityLabel="Back to previous onboarding step"
                >
                  <ChevronLeft size={20} color="#FFFFFF" strokeWidth={2.4} />
                </TouchableOpacity>
              </View>

              <View style={styles.topCenterSlot}>
                <BalliveWordmark width={104} />
              </View>

              <View style={[styles.topSideSlot, styles.topSideRight]}>
                <TouchableOpacity
                  style={styles.skipPill}
                  activeOpacity={0.78}
                  onPress={finishOnboarding}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessibilityRole="button"
                  accessibilityLabel="Skip onboarding"
                >
                  <Text style={styles.skipText}>Skip</Text>
                </TouchableOpacity>
              </View>
            </>
          )}
        </View>

        {/* Bottom Editorial Copy + 2-Step Indicator + Pill CTA */}
        <View style={[styles.bottomBlock, { paddingBottom: safeBottom + 20 }]}>
          <Animated.View
            style={{
              opacity: contentOpacity,
              transform: [{ translateX: contentTranslateX }],
            }}
          >
            <Text style={styles.headline}>{currentCopy.title}</Text>
            <Text style={styles.description}>{currentCopy.description}</Text>
          </Animated.View>

          <View style={styles.bottomControlsRow}>
            {/* Bottom-left two-step indicator */}
            <View style={styles.dotsRow} accessibilityLabel={`Step ${step + 1} of 2`}>
              <View style={[styles.dotBase, step === 0 ? styles.dotActive : styles.dotInactive]} />
              <View style={[styles.dotBase, step === 1 ? styles.dotActive : styles.dotInactive]} />
            </View>

            {/* Bottom-right solid white primary pill CTA */}
            <TouchableOpacity
              style={styles.primaryCtaPill}
              activeOpacity={0.86}
              onPress={handlePrimaryPress}
              accessibilityRole="button"
              accessibilityLabel={currentCopy.ctaLabel}
            >
              <Text style={styles.primaryCtaText}>{currentCopy.ctaLabel}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0E0D14',
  },
  overlayContainer: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'space-between',
    zIndex: 2,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  topSideSlot: {
    width: 76,
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  topSideRight: {
    alignItems: 'flex-end',
  },
  topCenterSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(18, 16, 28, 0.58)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipPill: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(18, 16, 28, 0.58)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: '#F4F2FC',
    letterSpacing: 0.1,
  },
  bottomBlock: {
    paddingHorizontal: 24,
  },
  headline: {
    fontSize: 33,
    fontWeight: '800',
    color: '#FFFFFF',
    lineHeight: 39,
    letterSpacing: -0.7,
    marginBottom: 12,
  },
  description: {
    fontSize: 15,
    fontWeight: '500',
    color: 'rgba(236, 233, 250, 0.84)',
    lineHeight: 22,
    maxWidth: 330,
  },
  bottomControlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 28,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  dotBase: {
    height: 5,
    borderRadius: 999,
  },
  dotActive: {
    width: 24,
    backgroundColor: '#7952FC',
  },
  dotInactive: {
    width: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.36)',
  },
  primaryCtaPill: {
    backgroundColor: '#FFFFFF',
    borderRadius: 999,
    paddingHorizontal: 28,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
    elevation: 6,
  },
  primaryCtaText: {
    fontSize: 15,
    fontWeight: '700',
    color: '#0E0D14',
    letterSpacing: -0.1,
  },
});

export default OnboardingScreen;
