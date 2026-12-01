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
import { FrostedBottomFade } from './FrostedBottomFade';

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
  paused?: boolean;
  opacity?: number;
  scrimVariant?: 'standard' | 'extendedProfile' | 'frostedLive';
  style?: StyleProp<ViewStyle>;
}

export const CurvedHeaderPlayerBackground: React.FC<CurvedHeaderPlayerBackgroundProps> = React.memo(({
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
  paused = false,
  opacity = 0.88,
  scrimVariant = 'standard',
  style,
}) => {
  const [imageFailed, setImageFailed] = useState(false);
  const [remoteFailed, setRemoteFailed] = useState(false);

  const trimmedPlayerUrl = playerImageUrl?.trim() || '';
  const isCustomUrl = trimmedPlayerUrl.length > 10 && !remoteFailed;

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

  // Rotate curated local header athletes cleanly ONLY while visible & app active
  useEffect(() => {
    if (disableRotation || paused || athletePool.length <= 1 || isCustomUrl || customSource) return;

    let intervalId: ReturnType<typeof setInterval> | null = null;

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
          duration: 650,
          useNativeDriver: true,
        }).start(() => {
          setPrevIndex(null);
        });
      }, 9000);
    };

    startRotationTimer();

    const subscription = AppState.addEventListener('change', nextState => {
      if (nextState === 'active') {
        startRotationTimer();
      } else if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
    });

    return () => {
      if (intervalId) clearInterval(intervalId);
      subscription.remove();
    };
  }, [athletePool.length, isCustomUrl, customSource, disableRotation, paused, fadeAnim]);

  if (imageFailed) {
    return null;
  }

  const pageBgColor = Colors.background || '#0E0D14';
  const isExtendedProfile = scrimVariant === 'extendedProfile';
  const isFrostedLive = scrimVariant === 'frostedLive';
  const effectiveBlur = blurRadius ?? (isFrostedLive ? 18 : undefined);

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
      {/* Previous image rendered ONLY during active crossfade transition */}
      {isCustomUrl && localFallback && remoteFailed ? (
        <Animated.Image
          source={localFallback}
          blurRadius={effectiveBlur}
          fadeDuration={0}
          style={[styles.playerImage, { opacity }]}
          resizeMode="cover"
          resizeMethod="resize"
        />
      ) : prevSource ? (
        <Animated.Image
          source={prevSource}
          blurRadius={effectiveBlur}
          fadeDuration={0}
          style={[styles.playerImage, { opacity }]}
          resizeMode="cover"
          resizeMethod="resize"
        />
      ) : null}

      {/* Single Primary Header Photograph */}
      <Animated.Image
        source={currentSource}
        blurRadius={effectiveBlur}
        fadeDuration={0}
        style={[
          styles.playerImage,
          { opacity: prevSource ? topOpacity : opacity },
        ]}
        resizeMode="cover"
        resizeMethod="resize"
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
          <View
            style={[
              StyleSheet.absoluteFillObject,
              { backgroundColor: 'rgba(18, 14, 34, 0.34)' },
            ]}
          />
          <LinearGradient
            colors={['rgba(10, 8, 18, 0.48)', 'rgba(14, 12, 24, 0.12)', 'transparent']}
            locations={[0, 0.28, 0.56]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFillObject}
          />
          <FrostedBottomFade
            fadeFraction={0.48}
            destinationColor={pageBgColor}
            strength="strong"
          />
        </>
      ) : isExtendedProfile ? (
        <>
          {/* Left-to-right readability scrim protecting profile identity without obscuring right athlete */}
          <LinearGradient
            colors={[
              'rgba(16, 13, 28, 0.86)',
              'rgba(18, 14, 30, 0.54)',
              'rgba(18, 14, 30, 0.14)',
              'transparent',
            ]}
            locations={[0, 0.34, 0.64, 0.94]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFillObject}
          />
          <LinearGradient
            colors={['rgba(14, 13, 20, 0.34)', 'transparent']}
            locations={[0, 0.3]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFillObject}
          />
          <FrostedBottomFade
            fadeFraction={0.42}
            destinationColor={pageBgColor}
          />
        </>
      ) : (
        <>
          {/* Subtle top safe-area feather keeping white system clock/icons clear */}
          <LinearGradient
            colors={['rgba(14, 13, 20, 0.34)', 'rgba(14, 13, 20, 0.08)', 'transparent']}
            locations={[0, 0.2, 0.46]}
            start={{ x: 0.5, y: 0 }}
            end={{ x: 0.5, y: 1 }}
            style={StyleSheet.absoluteFillObject}
          />
          {/* Left-to-right readability gradient preserving sharp right athlete */}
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
          />
          <FrostedBottomFade
            fadeFraction={0.46}
            destinationColor={pageBgColor}
          />
        </>
      )}
    </View>
  );
});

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
