/**
 * BALLIVE Universal Match Artwork Background Component
 * 
 * Strict Artwork Priority Engine:
 * 1. Valid original event-specific thumbnail (TheSportsDB, ESPN, broadcaster CDNs)
 *    -> Renders and preserves genuine match artwork.
 * 2. Original thumbnail missing, null, empty, invalid, or failed to load
 *    -> Renders dedicated league fallback background artwork (Premier League, LaLiga,
 *       Bundesliga, Champions League, Europa League, Conference League, General Football).
 *    -> Overlays transparent home emblem on the left and away emblem on the right directly
 *       without circular discs, white backgrounds, or typography overlays.
 * 3. Failure fallback: Clean neutral dark container (#161224).
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Image,
  StyleSheet,
  StyleProp,
  ViewStyle,
  ImageStyle,
  ImageSourcePropType,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { isGenuineEventArtwork } from '../../utils/sportBackgroundResolver';
import { DEFAULT_CREST } from '../../utils/teamCrestResolver';
import { resolveThumbnailBackground } from '../../utils/thumbnailBackgroundResolver';
import { teamEmblemService } from '../../services/teamEmblemService';
import Colors from '../../theme/colors';
import { TeamCrest } from './TeamCrest';
import { FrostedBottomFade } from './FrostedBottomFade';

export interface MatchArtworkBackgroundProps {
  matchId?: string;
  homeTeamName: string;
  awayTeamName: string;
  homeTeamId?: string;
  awayTeamId?: string;
  sport?: string;
  homeCrest?: string;
  awayCrest?: string;
  homeColor?: string;
  awayColor?: string;
  competition?: string;
  competitionLogo?: string;
  originalArtworkUrl?: string | null;
  featured?: boolean;
  disableBorderRadius?: boolean;
  preserveAspectComposition?: boolean;
  emblemsTopInset?: number;
  emblemsBottomInset?: number;
  topScrim?: boolean;
  frostedBottomFade?: boolean;
  destinationColor?: string;
  style?: StyleProp<ViewStyle>;
  imageStyle?: StyleProp<ImageStyle>;
  children?: React.ReactNode;
}

export const MatchArtworkBackground: React.FC<MatchArtworkBackgroundProps> = ({
  matchId,
  homeTeamName,
  awayTeamName,
  homeTeamId,
  awayTeamId,
  sport,
  homeCrest,
  awayCrest,
  competition,
  competitionLogo,
  originalArtworkUrl,
  featured = false,
  disableBorderRadius = false,
  preserveAspectComposition = false,
  emblemsTopInset,
  emblemsBottomInset,
  topScrim = false,
  frostedBottomFade = false,
  destinationColor = Colors.background || '#0E0D14',
  style,
  imageStyle,
  children,
}) => {
  // 1. Check if original artwork URL is genuine event artwork
  const isOriginalGenuine = Boolean(
    originalArtworkUrl && isGenuineEventArtwork(originalArtworkUrl)
  );

  const [imageLoadFailed, setImageLoadFailed] = useState(false);
  const [naturalSize, setNaturalSize] = useState<{ width: number; height: number } | null>(null);
  const [boxSize, setBoxSize] = useState<{ width: number; height: number } | null>(null);

  // Reset load states when original artwork URL changes
  useEffect(() => {
    setImageLoadFailed(false);
    setNaturalSize(null);
  }, [originalArtworkUrl]);

  // Determine whether to show overlay genuine artwork
  const shouldUseOriginal = isOriginalGenuine && !imageLoadFailed;

  // Determine whether an original remote poster would be overly cropped under `cover`
  const needsContainLayer = useMemo(() => {
    if (!preserveAspectComposition || !shouldUseOriginal || !naturalSize || !boxSize) {
      return false;
    }
    if (naturalSize.width <= 0 || naturalSize.height <= 0 || boxSize.width <= 0 || boxSize.height <= 0) {
      return false;
    }
    const natRatio = naturalSize.width / naturalSize.height;
    const boxRatio = boxSize.width / boxSize.height;
    // Prevent aggressive zooming (>20% horizontal crop on panoramic art or severe vertical slice on tall art)
    return natRatio / boxRatio > 1.2 || boxRatio / natRatio > 1.28;
  }, [preserveAspectComposition, shouldUseOriginal, naturalSize, boxSize]);

  // 2. Resolve league-specific fallback background artwork
  const fallbackSource = useMemo(() => {
    return resolveThumbnailBackground(competition, sport);
  }, [competition, sport]);

  // 3. Resolve team crests with stable IDs and names
  const resolvedHomeCrest = useMemo(() => {
    return teamEmblemService.resolveRemoteUrl(homeTeamId, homeCrest, homeTeamName, sport) || DEFAULT_CREST;
  }, [homeCrest, homeTeamId, homeTeamName, sport]);

  const resolvedAwayCrest = useMemo(() => {
    return teamEmblemService.resolveRemoteUrl(awayTeamId, awayCrest, awayTeamName, sport) || DEFAULT_CREST;
  }, [awayCrest, awayTeamId, awayTeamName, sport]);

  // Enlarge fallback emblems cleanly for cards and hero banners
  const emblemSize = featured ? 76 : preserveAspectComposition ? 74 : 68;
  const activeBlurSource: ImageSourcePropType | null =
    shouldUseOriginal && originalArtworkUrl
      ? { uri: originalArtworkUrl }
      : fallbackSource;

  return (
    <View
      style={[
        styles.container,
        disableBorderRadius && { borderRadius: 0 },
        frostedBottomFade && { backgroundColor: destinationColor },
        style,
      ]}
      onLayout={e => {
        if (!preserveAspectComposition && !frostedBottomFade) return;
        const { width, height } = e.nativeEvent.layout;
        if (width > 0 && height > 0) {
          setBoxSize(prev =>
            prev && Math.abs(prev.width - width) <= 1 && Math.abs(prev.height - height) <= 1
              ? prev
              : { width: Math.round(width), height: Math.round(height) }
          );
        }
      }}
    >
      {/* ── BASE LAYER: DEDICATED LEAGUE / SPORT FALLBACK ARTWORK ── */}
      <Image
        source={fallbackSource}
        style={[StyleSheet.absoluteFillObject, styles.fallbackImage]}
        resizeMode="cover"
      />

      {/* ── EMBLEMS OVERLAY ON FALLBACK THUMBNAIL (Home Left, Away Right) ── */}
      {!shouldUseOriginal ? (
        <View
          style={[
            StyleSheet.absoluteFillObject,
            styles.emblemsContainer,
            preserveAspectComposition && { paddingHorizontal: 28 },
            emblemsTopInset !== undefined && { paddingTop: emblemsTopInset },
            emblemsBottomInset !== undefined && { paddingBottom: emblemsBottomInset },
          ]}
          pointerEvents="none"
        >
          {/* Left Slot: Home Team Emblem */}
          <View style={styles.leftEmblemSlot}>
            <TeamCrest
              uri={resolvedHomeCrest}
              teamId={homeTeamId}
              teamName={homeTeamName}
              sport={sport}
              size={emblemSize}
            />
          </View>

          {/* Right Slot: Away Team Emblem */}
          <View style={styles.rightEmblemSlot}>
            <TeamCrest
              uri={resolvedAwayCrest}
              teamId={awayTeamId}
              teamName={awayTeamName}
              sport={sport}
              size={emblemSize}
            />
          </View>
        </View>
      ) : null}

      {/* ── OVERLAY LAYER: ORIGINAL GENUINE EVENT ARTWORK (When available & loaded) ── */}
      {shouldUseOriginal && originalArtworkUrl ? (
        needsContainLayer ? (
          <>
            {/* Ambient edge fill behind notch/status bar & bottom fade so zero letterbox bars appear */}
            <Image
              source={{ uri: originalArtworkUrl }}
              style={[StyleSheet.absoluteFillObject, styles.originalImage, { opacity: 0.36 }]}
              resizeMode="cover"
              blurRadius={14}
            />
            <View
              style={[StyleSheet.absoluteFillObject, { backgroundColor: 'rgba(14, 10, 22, 0.34)' }]}
              pointerEvents="none"
            />
            <Image
              source={{ uri: originalArtworkUrl }}
              style={[
                {
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: Math.round((emblemsTopInset || 0) * 0.25),
                  bottom: frostedBottomFade
                    ? Math.round((emblemsBottomInset || 0) * 0.14)
                    : Math.round((emblemsBottomInset || 0) * 0.25),
                },
                imageStyle,
              ]}
              resizeMode="contain"
              onLoad={e => {
                const src = e.nativeEvent?.source;
                if (src?.width && src?.height) {
                  setNaturalSize({ width: src.width, height: src.height });
                }
              }}
              onError={() => setImageLoadFailed(true)}
            />
          </>
        ) : (
          <Image
            source={{ uri: originalArtworkUrl }}
            style={[
              StyleSheet.absoluteFillObject,
              styles.originalImage,
              imageStyle,
            ]}
            resizeMode="cover"
            onLoad={e => {
              const src = e.nativeEvent?.source;
              if (src?.width && src?.height) {
                setNaturalSize({ width: src.width, height: src.height });
              }
            }}
            onError={() => setImageLoadFailed(true)}
          />
        )
      ) : null}

      {/* Top status-bar & navigation button readability feather for full-bleed heroes */}
      {topScrim && (
        <LinearGradient
          colors={['rgba(14, 10, 22, 0.56)', 'rgba(14, 10, 22, 0.14)', 'transparent']}
          locations={[0, 0.48, 1]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={styles.topScrimGradient}
          pointerEvents="none"
        />
      )}

      {frostedBottomFade ? (
        <FrostedBottomFade
          source={activeBlurSource}
          imageOpacity={needsContainLayer ? 0.42 : 1}
          containerWidth={boxSize?.width || 0}
          containerHeight={boxSize?.height || 0}
          fadeFraction={0.44}
          minFadeHeight={92}
          destinationColor={destinationColor}
          strength="strong"
        />
      ) : (
        /* Standard bottom vignette ensuring card text and live scores remain razor-sharp */
        <LinearGradient
          colors={
            preserveAspectComposition
              ? ['transparent', 'rgba(14, 10, 22, 0.34)']
              : ['transparent', 'rgba(14, 10, 22, 0.62)']
          }
          start={{ x: 0, y: preserveAspectComposition ? 0.68 : 0.55 }}
          end={{ x: 0, y: 1 }}
          style={StyleSheet.absoluteFillObject}
          pointerEvents="none"
        />
      )}

      {/* Overlay Children: Top competition row, status pills, bookmark */}
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: '100%',
    borderRadius: 18,
    overflow: 'hidden',
    justifyContent: 'space-between',
    backgroundColor: '#161224',
  },
  fallbackImage: {
    width: '100%',
    height: '100%',
  },
  originalImage: {
    width: '100%',
    height: '100%',
  },
  topScrimGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '38%',
  },
  emblemsContainer: {
    flexDirection: 'row',
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 12,
  },
  leftEmblemSlot: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  rightEmblemSlot: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
});

export default MatchArtworkBackground;
