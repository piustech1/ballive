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

import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Image,
  StyleSheet,
  StyleProp,
  ViewStyle,
  ImageStyle,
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

  const emblemSize = featured ? 76 : preserveAspectComposition ? 74 : 68;

  return (
    <View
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
          resizeMode="cover"
          resizeMethod="resize"
          fadeDuration={0}
          onError={() => setImageLoadFailed(true)}
        />
      ) : (
        <>
          {/* League Fallback Artwork + Home/Away Crests */}
          {fallbackSource && (
            <Image
              source={fallbackSource}
              style={[StyleSheet.absoluteFillObject, styles.fallbackImage]}
              resizeMode="cover"
              resizeMethod="resize"
              fadeDuration={0}
            />
          )}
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
            <View style={styles.leftEmblemSlot}>
              <TeamCrest
                uri={resolvedHomeCrest}
                teamId={homeTeamId}
                teamName={homeTeamName}
                sport={sport}
                size={emblemSize}
              />
            </View>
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
