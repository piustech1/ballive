import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  View,
  Animated,
  StyleSheet,
  StyleProp,
  ViewStyle,
  ImageSourcePropType,
  AppState,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Colors from '../../theme/colors';
import { playerAssetService, AthleteKey, AthleteInfo } from '../../services/playerAssetService';

export interface CurvedHeaderPlayerBackgroundProps {
  sport?: string;
  athlete?: AthleteKey;
  screen?: 'home' | 'discover' | 'saved' | 'profile' | 'details';
  teamName?: string;
  homeTeam?: string;
  awayTeam?: string;
  sectionId?: string;
  playerImageUrl?: string | null;
  customSource?: ImageSourcePropType | null;
  fallbackSource?: ImageSourcePropType | null;
  blurRadius?: number;
  disableRotation?: boolean;
  opacity?: number;
  scrimVariant?: 'standard' | 'extendedProfile' | 'frostedLive';
  style?: StyleProp<ViewStyle>;
}

export const CurvedHeaderPlayerBackground: React.FC<CurvedHeaderPlayerBackgroundProps> = ({
  sport = 'soccer',
  athlete,
  screen,
  teamName,
  homeTeam,
  awayTeam,
  sectionId,
  playerImageUrl,
  customSource = null,
  fallbackSource = null,
  blurRadius,
  disableRotation = false,
  opacity = 0.8,
  scrimVariant = 'standard',
  style,
}) => {
  const [imageFailed, setImageFailed] = useState(false);
  const [remoteFailed, setRemoteFailed] = useState(false);

  const trimmedPlayerUrl = playerImageUrl?.trim() || '';
  const isCustomUrl = trimmedPlayerUrl.length > 10 && !remoteFailed;

  // 1. Resolve athlete pool for smooth crossfade rotation (skipped when custom URL/source or rotation disabled)
  const athletePool: AthleteInfo[] = useMemo(() => {
    if (isCustomUrl || customSource) {
      return [];
    }
    return playerAssetService.getAthletePool({
      screen,
      sport,
      teamName,
      homeTeam,
      awayTeam,
      athleteKey: athlete,
      sectionId,
    });
  }, [screen, sport, teamName, homeTeam, awayTeam, athlete, sectionId, isCustomUrl, customSource]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [prevIndex, setPrevIndex] = useState<number | null>(null);
  const currentIndexRef = useRef(0);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    setImageFailed(false);
    setRemoteFailed(false);
    setCurrentIndex(0);
    setPrevIndex(null);
    currentIndexRef.current = 0;
    fadeAnim.setValue(1);
  }, [trimmedPlayerUrl, customSource, homeTeam, awayTeam, sport, fadeAnim]);

  // 2. Automatic rotating player selection with smooth crossfade (8-second interval)
  useEffect(() => {
    if (disableRotation || athletePool.length <= 1 || isCustomUrl || customSource) return;

    let intervalId: NodeJS.Timeout | null = null;

    const startRotationTimer = () => {
      if (intervalId) clearInterval(intervalId);
      intervalId = setInterval(() => {
        const fromIdx = currentIndexRef.current;
        const toIdx = (fromIdx + 1) % athletePool.length;
        currentIndexRef.current = toIdx;

        setPrevIndex(fromIdx);
        setCurrentIndex(toIdx);
        fadeAnim.setValue(0);

        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 750,
          useNativeDriver: true,
        }).start(() => {
          setPrevIndex(null);
        });
      }, 8000);
    };

    startRotationTimer();

    // Pause timer when app is backgrounded, resume when active
    const subscription = AppState.addEventListener('change', nextState => {
      if (nextState === 'active') {
        startRotationTimer();
      } else {
        if (intervalId) {
          clearInterval(intervalId);
          intervalId = null;
        }
      }
    });

    return () => {
      if (intervalId) clearInterval(intervalId);
      subscription.remove();
    };
  }, [athletePool.length, isCustomUrl, customSource, disableRotation, fadeAnim]);

  if (imageFailed) {
    return null;
  }

  const headerBgColor = Colors.headerPurple || '#1E1730';
  const pageBgColor = Colors.background || '#0E0D14';
  const isExtendedProfile = scrimVariant === 'extendedProfile';
  const isFrostedLive = scrimVariant === 'frostedLive';
  const effectiveBlur = blurRadius ?? (isFrostedLive ? 20 : undefined);

  const localFallback: ImageSourcePropType =
    customSource || fallbackSource || athletePool[currentIndex]?.source || athletePool[0]?.source;
  const currentSource: ImageSourcePropType = isCustomUrl
    ? { uri: trimmedPlayerUrl }
    : localFallback;

  const prevSource: ImageSourcePropType | null =
    !isCustomUrl && !customSource && prevIndex !== null && athletePool[prevIndex]
      ? athletePool[prevIndex].source
      : null;

  const topOpacity = fadeAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, opacity],
  });

  return (
    <View style={[styles.container, style]} pointerEvents="none">
      {/* Underlying local fallback during remote load OR previous athlete during crossfade */}
      {isCustomUrl && localFallback ? (
        <Animated.Image
          source={localFallback}
          blurRadius={effectiveBlur}
          style={[styles.playerImage, { opacity }]}
          resizeMode="cover"
        />
      ) : prevSource ? (
        <Animated.Image
          source={prevSource}
          blurRadius={effectiveBlur}
          style={[styles.playerImage, { opacity }]}
          resizeMode="cover"
        />
      ) : null}

      {/* Active Contextual Backdrop Photo (Fills entire cavity naturally) */}
      <Animated.Image
        source={currentSource}
        blurRadius={effectiveBlur}
        style={[
          styles.playerImage,
          { opacity: prevSource ? topOpacity : opacity },
        ]}
        resizeMode="cover"
        onError={() => {
          if (isCustomUrl) {
            setRemoteFailed(true);
          } else {
            setImageFailed(true);
          }
        }}
      />

      {isFrostedLive ? (
        <>
          {/* Soft frosted translucent tint to unify varied sports artwork into moody atmospheric glass */}
          <View
            style={[
              StyleSheet.absoluteFillObject,
              { backgroundColor: 'rgba(18, 14, 34, 0.42)' },
            ]}
          />

          {/* Top safe-area contrast feather + smooth melt into #0E0D14 around top of live player */}
          <LinearGradient
            colors={[
              'rgba(10, 8, 18, 0.56)',
              'rgba(14, 12, 24, 0.22)',
              'rgba(14, 13, 20, 0.72)',
              pageBgColor,
            ]}
            locations={[0, 0.34, 0.74, 1.0]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFillObject}
          />
        </>
      ) : isExtendedProfile ? (
        <>
          {/* Left-to-right readability scrim for enlarged profile identity without obscuring right athlete */}
          <LinearGradient
            colors={[
              'rgba(18, 14, 30, 0.94)',
              'rgba(21, 16, 36, 0.72)',
              'rgba(21, 16, 36, 0.24)',
              'rgba(18, 14, 30, 0.08)',
            ]}
            locations={[0, 0.34, 0.65, 1]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFillObject}
          />

          {/* Subtle top & bottom atmospheric feather so athlete photo extends seamlessly down to the curved clip */}
          <LinearGradient
            colors={[
              'rgba(18, 14, 30, 0.42)',
              'transparent',
              'rgba(18, 14, 30, 0.08)',
              'rgba(18, 14, 30, 0.42)',
            ]}
            locations={[0, 0.22, 0.7, 1.0]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFillObject}
          />
        </>
      ) : (
        <>
          {/* Horizontal Linear Gradient: Left-to-right fade protecting title & search, opening to full athlete view */}
          <LinearGradient
            colors={[
              headerBgColor,
              'rgba(30, 23, 48, 0.75)',
              'rgba(30, 23, 48, 0.20)',
              'transparent',
            ]}
            locations={[0, 0.28, 0.58, 0.88]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFillObject}
          />

          {/* Vertical Linear Gradient: Soft bottom blend without dimming athlete faces */}
          <LinearGradient
            colors={[
              'transparent',
              'rgba(30, 23, 48, 0.05)',
              'rgba(30, 23, 48, 0.65)',
              headerBgColor,
            ]}
            locations={[0, 0.65, 0.88, 1.0]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFillObject}
          />

          {/* Diagonal Corner Vignette: Softens the bottom-right corner into the curved contour */}
          <LinearGradient
            colors={['transparent', 'rgba(30, 23, 48, 0.35)', headerBgColor]}
            locations={[0, 0.82, 1.0]}
            start={{ x: 0.4, y: 0.4 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFillObject}
          />
        </>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    overflow: 'hidden',
  },
  playerImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
});

export default CurvedHeaderPlayerBackground;
