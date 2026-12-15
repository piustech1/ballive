import React, { useMemo } from 'react';
import { View, Text, Image, StyleSheet, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Colors from '../../theme/colors';
import { DiscoverMatchup } from '../../constants/discoverData';
import { resolveSportBackground } from '../../utils/sportBackgroundResolver';
import { TVType } from '../theme/tvTheme';

interface TVUpcomingPreviewScreenProps {
  matchup: DiscoverMatchup;
}

/**
 * TV never shows the phone-style match-details page for a non-live match —
 * there's nothing to stream yet, so selecting it just shows when it airs (or, for a
 * finished match, the final score). Fullscreen background + one line of text, nothing
 * else. BACK returns.
 */
export const TVUpcomingPreviewScreen: React.FC<TVUpcomingPreviewScreenProps> = ({ matchup }) => {
  const { width, height } = useWindowDimensions();
  const isFinished = matchup.status === 'FT';

  const backgroundUrl = useMemo(
    () =>
      resolveSportBackground(
        matchup.sport,
        matchup.competition,
        matchup.poster,
        matchup.homeTeam.name,
        matchup.awayTeam.name,
        matchup.id,
        matchup.homeTeam.crestUrl,
        matchup.awayTeam.crestUrl
      ),
    [matchup]
  );

  return (
    <View style={[styles.root, { width, height }]}>
      <Image source={{ uri: backgroundUrl }} style={StyleSheet.absoluteFillObject} resizeMode="cover" />
      <LinearGradient
        colors={['rgba(10,9,16,0.1)', 'rgba(10,9,16,0.75)']}
        start={{ x: 0.5, y: 0.35 }}
        end={{ x: 0.5, y: 1 }}
        style={StyleSheet.absoluteFillObject}
        pointerEvents="none"
      />
      <View style={styles.timeWrap}>
        {isFinished ? (
          <>
            <Text style={styles.dateLabel}>FULL TIME</Text>
            <Text style={styles.timeLabel}>
              {matchup.homeTeam.score ?? 0} — {matchup.awayTeam.score ?? 0}
            </Text>
          </>
        ) : (
          <>
            <Text style={styles.dateLabel}>{matchup.kickoffDate || 'Upcoming'}</Text>
            <Text style={styles.timeLabel}>{matchup.kickoffTime}</Text>
          </>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    backgroundColor: '#0A0910',
  },
  timeWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: '14%',
    alignItems: 'center',
  },
  dateLabel: {
    fontSize: TVType.body,
    fontWeight: '600',
    color: 'rgba(255,255,255,0.78)',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  timeLabel: {
    fontSize: TVType.display,
    fontWeight: '800',
    color: '#FFFFFF',
  },
});

export default TVUpcomingPreviewScreen;
