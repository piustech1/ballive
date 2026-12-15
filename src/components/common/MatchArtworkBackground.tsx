/**
 * BALLIVE Universal Match Artwork Background Component
 *
 * Strict Artwork Priority Engine (Single Primary Image Strategy):
 * 1. Valid original event-specific thumbnail (TheSportsDB, ESPN, broadcaster CDNs)
 *    -> Renders ONLY that single sharp event image full-bleed edge-to-edge (no purple fallback underneath).
 * 2. Original thumbnail missing, null, empty, invalid, or failed to load
 *    -> Renders dedicated league fallback artwork + left/right flat team crests.
 * 3. Failure fallback: Clean dark surface (#161224 / #0E0D14).
 */

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  StyleSheet,
  StyleProp,
  ViewStyle,
  ImageStyle,
  LayoutChangeEvent,
} from 'react-native';
import { Image } from 'expo-image';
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

export const MatchArtworkBackground: React.FC<MatchArtworkBackgroundProps> = React.memo(({
  homeTeamName,
  awayTeamName,
  homeTeamId,
  awayTeamId,
  sport,
  homeCrest,
  awayCrest,
  competition,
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
  const isOriginalGenuine = Boolean(
    originalArtworkUrl && isGenuineEventArtwork(originalArtworkUrl)
  );

  // Crest size must track the card's actual rendered width, not a fixed pixel constant - a 68-76px
  // crest is proportionate on a wide hero card but swallows the center competition emblem on a
  // narrow compact grid card. Measuring width here keeps each crest a fixed FRACTION of its own
  // card (clamped to sane bounds), so it scales down cleanly instead of colliding regardless of
  // where this component is used.
  const [containerWidth, setContainerWidth] = useState(0);
  const handleLayout = useCallback((e: LayoutChangeEvent) => {
    const w = e.nativeEvent.layout.width;
    setContainerWidth(prev => (Math.abs(prev - w) > 1 ? w : prev));
  }, []);

  const [imageLoadFailed, setImageLoadFailed] = useState(false);

  useEffect(() => {
    setImageLoadFailed(false);
  }, [originalArtworkUrl]);

  const shouldUseOriginal = isOriginalGenuine && !imageLoadFailed;

  const fallbackSource = useMemo(() => {
    return shouldUseOriginal ? null : resolveThumbnailBackground(competition, sport);
  }, [shouldUseOriginal, competition, sport]);

  const resolvedHomeCrest = useMemo(() => {
    if (shouldUseOriginal) return DEFAULT_CREST;
    return teamEmblemService.resolveRemoteUrl(homeTeamId, homeCrest, homeTeamName, sport) || DEFAULT_CREST;
  }, [shouldUseOriginal, homeCrest, homeTeamId, homeTeamName, sport]);

  const resolvedAwayCrest = useMemo(() => {
    if (shouldUseOriginal) return DEFAULT_CREST;
    return teamEmblemService.resolveRemoteUrl(awayTeamId, awayCrest, awayTeamName, sport) || DEFAULT_CREST;
  }, [shouldUseOriginal, awayCrest, awayTeamId, awayTeamName, sport]);

  // Each side zone is 28% of card width (6%-34% and 66%-94%); keep the crest comfortably inside
  // it rather than filling it edge-to-edge, so it never brushes the reserved 38%-62% center zone
  // even with generous zone padding. Falls back to the old fixed sizes before the first layout
  // measurement lands.
  const fallbackSize = featured ? 76 : preserveAspectComposition ? 74 : 68;
  const emblemSize = containerWidth > 0
    ? Math.min(84, Math.max(30, Math.round(containerWidth * 0.17)))
    : fallbackSize;
  const scrimSize = Math.round(emblemSize * 1.5);

  return (
    <View
      onLayout={handleLayout}
      style={[
        styles.container,
        disableBorderRadius && { borderRadius: 0 },
        frostedBottomFade && { backgroundColor: destinationColor },
        style,
      ]}
    >
      {shouldUseOriginal && originalArtworkUrl ? (
        /* Single Sharp Full-Bleed Event Artwork (zero fallback leakage, zero blurred duplicates) */
        <Image
          source={{ uri: originalArtworkUrl }}
          style={[StyleSheet.absoluteFillObject, styles.originalImage, imageStyle]}
          contentFit="cover"
          transition={0}
          cachePolicy="disk"
          onError={() => setImageLoadFailed(true)}
        />
      ) : (
        <>
          {/* League Fallback Artwork + Home/Away Crests */}
          {fallbackSource && (
            <Image
              source={fallbackSource}
              style={[StyleSheet.absoluteFillObject, styles.fallbackImage]}
              contentFit="cover"
              transition={0}
              cachePolicy="memory-disk"
            />
          )}
          <View
            style={[
              StyleSheet.absoluteFillObject,
              emblemsTopInset !== undefined && { paddingTop: emblemsTopInset },
              emblemsBottomInset !== undefined && { paddingBottom: emblemsBottomInset },
            ]}
            pointerEvents="none"
          >
            {/* Left (home) safe zone: 6%-34% width. Never enters the reserved 38%-62% center
                zone, where the fallback template's own competition emblem lives. */}
            <View style={styles.leftEmblemSlot}>
              <View
                style={[
                  styles.crestScrim,
                  { width: scrimSize, height: scrimSize, borderRadius: scrimSize / 2 },
                ]}
              />
              <TeamCrest
                uri={resolvedHomeCrest}
                teamId={homeTeamId}
                teamName={homeTeamName}
                sport={sport}
                size={emblemSize}
              />
            </View>
            {/* Right (away) safe zone: 66%-94% width - mirrors the left zone exactly. */}
            <View style={styles.rightEmblemSlot}>
              <View
                style={[
                  styles.crestScrim,
                  { width: scrimSize, height: scrimSize, borderRadius: scrimSize / 2 },
                ]}
              />
              <TeamCrest
                uri={resolvedAwayCrest}
                teamId={awayTeamId}
                teamName={awayTeamName}
                sport={sport}
                size={emblemSize}
              />
            </View>
          </View>
        </>
      )}

      {/* Subtle top status-bar & nav icon feather for edge-to-edge heroes */}
      {topScrim && (
        <LinearGradient
          colors={['rgba(14, 13, 20, 0.44)', 'rgba(14, 13, 20, 0.12)', 'transparent']}
          locations={[0, 0.45, 1]}
          start={{ x: 0.5, y: 0 }}
          end={{ x: 0.5, y: 1 }}
          style={styles.topScrimGradient}
          pointerEvents="none"
        />
      )}

      {frostedBottomFade ? (
        <FrostedBottomFade
          fadeFraction={0.40}
          destinationColor={destinationColor}
          strength="strong"
        />
      ) : (
        <LinearGradient
          colors={
            preserveAspectComposition
              ? ['transparent', 'rgba(14, 10, 22, 0.30)']
              : ['transparent', 'rgba(14, 10, 22, 0.62)']
          }
          start={{ x: 0, y: preserveAspectComposition ? 0.68 : 0.55 }}
          end={{ x: 0, y: 1 }}
          style={StyleSheet.absoluteFillObject}
          pointerEvents="none"
        />
      )}

      {children}
    </View>
  );
});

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
    height: '32%',
  },
  // Hard percentage safe zones, independent of the card's actual pixel width: left occupies
  // 6%-34%, right occupies 66%-94% (mirrored via `right`), leaving 34%-66% permanently clear for
  // the fallback template's own center competition emblem - a 38%-62% reservation sits safely
  // nested inside that gap with margin either side.
  leftEmblemSlot: {
    position: 'absolute',
    left: '6%',
    width: '28%',
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rightEmblemSlot: {
    position: 'absolute',
    right: '6%',
    width: '28%',
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  crestScrim: {
    position: 'absolute',
    backgroundColor: 'rgba(10, 15, 28, 0.34)',
  },
});

export default MatchArtworkBackground;
