import React from 'react';
import { View, Image, StyleSheet, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BalliveWordmark } from '../../components/common/BalliveWordmark';
import Colors from '../../theme/colors';

const SPLASH_BACKGROUND = require('../../../assets/launch/splash_background_tv.jpg');

interface TVSplashScreenProps {
  progress: number;
}

export const TVSplashScreen: React.FC<TVSplashScreenProps> = ({ progress }) => {
  const clamped = Math.max(0, Math.min(1, progress));
  const { width, height } = useWindowDimensions();

  return (
    <View style={styles.container}>
      <Image
        source={SPLASH_BACKGROUND}
        style={[StyleSheet.absoluteFillObject, { width, height }]}
        resizeMode="cover"
        resizeMethod="resize"
        fadeDuration={0}
      />
      <LinearGradient
        colors={['transparent', 'rgba(14,13,20,0.55)', Colors.background]}
        locations={[0, 0.55, 1]}
        style={StyleSheet.absoluteFillObject}
      />
      <View style={styles.content}>
        <BalliveWordmark width={220} style={{ marginBottom: 28 }} />
        <View style={styles.track}>
          <View style={[styles.fill, { width: `${clamped * 100}%` }]} />
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  content: {
    alignItems: 'center',
    paddingBottom: '8%',
  },
  track: {
    width: 240,
    height: 6,
    borderRadius: 99,
    backgroundColor: 'rgba(255,255,255,0.14)',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: Colors.categoryPremierLeague,
    borderRadius: 99,
  },
});

export default TVSplashScreen;
