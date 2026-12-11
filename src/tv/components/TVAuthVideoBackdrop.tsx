import React from 'react';
import { View, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { VideoView, useVideoPlayer } from 'expo-video';

const TV_AUTH_VIDEO = require('../../../assets/launch/onboarding_bg_tv.mp4');

/**
 * TV port of AuthVideoBackdrop — the same looping stadium footage behind Sign In on mobile,
 * re-encoded landscape for the TV frame. Same player config: looped, muted, full-bleed.
 */
export const TVAuthVideoBackdrop: React.FC = () => {
  const player = useVideoPlayer(TV_AUTH_VIDEO, p => {
    p.loop = true;
    p.muted = true;
    p.play();
  });

  return (
    <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
      <VideoView
        player={player}
        style={StyleSheet.absoluteFillObject}
        contentFit="cover"
        nativeControls={false}
        pointerEvents="none"
      />
      <LinearGradient
        colors={[
          'rgba(14, 13, 20, 0.86)',
          'rgba(22, 18, 36, 0.54)',
          'rgba(22, 18, 36, 0.12)',
          'transparent',
        ]}
        locations={[0, 0.3, 0.6, 0.92]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={StyleSheet.absoluteFillObject}
      />
      <LinearGradient
        colors={['rgba(14, 13, 20, 0.4)', 'transparent']}
        locations={[0, 0.3]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFillObject}
      />
    </View>
  );
};

export default TVAuthVideoBackdrop;
