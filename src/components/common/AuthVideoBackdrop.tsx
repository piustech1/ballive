import React, { useEffect } from 'react';
import { View, StyleSheet, AppState } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { VideoView, useVideoPlayer } from 'expo-video';

// The exact same looping stadium background used on Onboarding 1 & 2 (assets/launch/onboarding_bg.mp4).
// Reused here, as a single mounted player, so Login <-> Sign Up never reloads or duplicates the video.
const ONBOARDING_VIDEO = require('../../../assets/launch/onboarding_bg.mp4');

interface AuthVideoBackdropProps {
  /** Pauses the shared player, e.g. once auth succeeds and the screen is about to unmount. */
  paused?: boolean;
}

/**
 * Full-screen looping video background + readability scrim for the Login / Sign Up screens.
 * Mount once per auth flow (not per screen) so switching between Login and Sign Up never
 * remounts or reloads the video.
 */
export const AuthVideoBackdrop: React.FC<AuthVideoBackdropProps> = ({ paused = false }) => {
  const player = useVideoPlayer(ONBOARDING_VIDEO, p => {
    p.loop = true;
    p.muted = true;
    p.audioMixingMode = 'mixWithOthers';
    p.play();
  });

  useEffect(() => {
    if (paused) {
      try {
        player.pause();
      } catch {
        // ignore pause errors during unmount
      }
    } else {
      try {
        player.play();
      } catch {
        // ignore transient player state
      }
    }
  }, [paused, player]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', nextState => {
      if (nextState === 'active' && !paused) {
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
  }, [player, paused]);

  return (
    <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
      <VideoView
        player={player}
        style={StyleSheet.absoluteFillObject}
        contentFit="cover"
        nativeControls={false}
        allowsFullscreen={false}
        allowsPictureInPicture={false}
      />

      {/* Balanced readability scrim: deeper at the edges where form content sits, lighter mid-screen. */}
      <LinearGradient
        colors={[
          'rgba(10, 9, 16, 0.62)',
          'rgba(10, 9, 16, 0.22)',
          'rgba(10, 9, 16, 0.5)',
          'rgba(10, 9, 16, 0.92)',
        ]}
        locations={[0, 0.3, 0.58, 1]}
        style={StyleSheet.absoluteFillObject}
        pointerEvents="none"
      />
    </View>
  );
};

export default AuthVideoBackdrop;
