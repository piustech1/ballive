import React from 'react';
import { View, StyleSheet, useWindowDimensions } from 'react-native';
import Colors from '../../theme/colors';
import { DiscoverMatchup } from '../../constants/discoverData';
import { LiveStreamPlayer } from '../../components/player/LiveStreamPlayer';
import { useAppNavigationActions } from '../../navigation/NavigationContext';

interface TVLivePlayerScreenProps {
  match: DiscoverMatchup;
}

/**
 * TV never shows a details page for a live match — selecting it is the intent
 * to watch, so this screen IS the stream, full-bleed, from the first frame.
 * The hardware BACK button pops the nav stack via NavigationContext's global
 * handler; there is nothing else on this screen to navigate away from.
 */
export const TVLivePlayerScreen: React.FC<TVLivePlayerScreenProps> = ({ match }) => {
  const { width, height } = useWindowDimensions();
  const { goBack } = useAppNavigationActions();

  return (
    <View style={[styles.root, { width, height }]}>
      <LiveStreamPlayer
        streamUrl={match.streamUrl}
        streams={match.streams}
        isLive
        isFullscreen
        poster={match.poster || undefined}
        title={`${match.homeTeam.name} vs ${match.awayTeam.name}`}
        homeTeamName={match.homeTeam.name}
        awayTeamName={match.awayTeam.name}
        borderRadius={0}
        style={{ width, height }}
        onStreamEnded={goBack}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    backgroundColor: '#000000',
  },
});

export default TVLivePlayerScreen;
