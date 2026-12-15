import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View, StyleSheet, useWindowDimensions } from 'react-native';
import Colors from '../../theme/colors';
import { DiscoverMatchup } from '../../constants/discoverData';
import { LiveStreamPlayer, StreamMirror } from '../../components/player/LiveStreamPlayer';
import { useAppNavigationActions } from '../../navigation/NavigationContext';
import { streamingApiService } from '../../services/streamingApiService';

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

  // Many matches' only given "stream" is a `/stream/tv/<id>.json` manifest endpoint - a
  // placeholder the app still has to fetch and resolve into a real playable URL, not something
  // a video player can ever load directly. LiveStreamDetailsScreen (mobile) already does this
  // resolution before handing anything to the player; this screen used to skip it entirely and
  // hand the raw placeholder straight to LiveStreamPlayer, which correctly refuses to play it -
  // on TV that refusal was wired straight to onStreamEnded, instantly exiting back to Home. That
  // was the actual cause of "stream buffers for a second then kicks back to Home".
  const isDirectMediaUrl = Boolean(
    match.streamUrl && !match.streamUrl.endsWith('.json') && !match.streamUrl.includes('/stream/tv/')
  );
  const [resolvedStreams, setResolvedStreams] = useState<StreamMirror[] | undefined>(() => {
    if (match.streams && match.streams.length > 0 && !match.streams[0].url.endsWith('.json')) {
      return match.streams;
    }
    if (isDirectMediaUrl) {
      return [{ id: 'srv-primary', name: 'Server 1 (Live HD Broadcast)', url: match.streamUrl! }];
    }
    return undefined;
  });
  const [isResolving, setIsResolving] = useState(!resolvedStreams);
  const [unresolved, setUnresolved] = useState(false);

  useEffect(() => {
    if (resolvedStreams) return;
    let isMounted = true;

    const resolveWithRetry = async (attempt = 1) => {
      if (!isMounted) return;
      try {
        const mirrors = await streamingApiService.resolveStreamMirrors(
          match.id,
          match.competition,
          match.homeTeam?.name,
          match.awayTeam?.name
        );
        if (!isMounted) return;
        if (mirrors.length > 0) {
          setResolvedStreams(mirrors);
          setIsResolving(false);
        } else if (attempt < 2) {
          setTimeout(() => isMounted && resolveWithRetry(attempt + 1), 1500);
        } else {
          setIsResolving(false);
          setUnresolved(true);
        }
      } catch {
        if (attempt < 2 && isMounted) {
          setTimeout(() => isMounted && resolveWithRetry(attempt + 1), 1500);
        } else if (isMounted) {
          setIsResolving(false);
          setUnresolved(true);
        }
      }
    };

    resolveWithRetry(1);
    return () => {
      isMounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (isResolving || unresolved) {
    return (
      <View style={[styles.root, styles.centerContent, { width, height }]}>
        {isResolving ? (
          <>
            <ActivityIndicator size="large" color={Colors.headerPurple || '#7952FC'} />
            <Text style={styles.statusText}>Connecting to broadcast…</Text>
          </>
        ) : (
          <Text style={styles.statusText}>This broadcast isn't available right now.</Text>
        )}
      </View>
    );
  }

  return (
    <View style={[styles.root, { width, height }]}>
      <LiveStreamPlayer
        streamUrl={resolvedStreams![0].url}
        streams={resolvedStreams}
        isLive
        isFullscreen
        poster={match.poster || undefined}
        title={`${match.homeTeam?.name || 'Home'} vs ${match.awayTeam?.name || 'Away'}`}
        homeTeamName={match.homeTeam?.name}
        awayTeamName={match.awayTeam?.name}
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
  centerContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusText: {
    marginTop: 16,
    color: 'rgba(255,255,255,0.8)',
    fontSize: 18,
    fontWeight: '600',
  },
});

export default TVLivePlayerScreen;
