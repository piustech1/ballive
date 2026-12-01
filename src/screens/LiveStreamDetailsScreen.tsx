import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Share,
  StatusBar,
  NativeModules,
  Platform,
  BackHandler,
  ActivityIndicator,
  InteractionManager,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ScreenOrientation from 'expo-screen-orientation';
import {
  Bell,
  BellRing,
  Share2,
  Clock,
  ArrowLeft,
  CheckCircle,
  RefreshCw,
  WifiOff,
} from 'lucide-react-native';
import Colors from '../theme/colors';
import { CurvedHeaderPlayerBackground } from '../components/common/CurvedHeaderPlayerBackground';
import { getTeamCrest } from '../utils/teamCrestResolver';
import {
  isGenuineEventArtwork,
  normalizeSportKey,
  resolveSportBackground,
} from '../utils/sportBackgroundResolver';
import { resolveThumbnailBackground } from '../utils/thumbnailBackgroundResolver';
import { playerAssetService } from '../services/playerAssetService';
import { theSportsDbService } from '../services/theSportsDbService';
import { DiscoverMatchup, UPCOMING_HIGHLIGHTS } from '../constants/discoverData';
import { WinProbabilityBar } from '../components/match/WinProbabilityBar';
import { winProbabilityService, WinProbabilityResult } from '../services/winProbabilityService';
import { useProfile } from '../hooks/useProfile';
import {
  getAllLiveStreamMatches,
  resolveLiveMatchToMatchup,
  determineMatchRoute,
  findTeamById,
} from '../navigation/navHelpers';
import { useAppNavigation } from '../navigation/NavigationContext';
import {
  normalizeMatchStatus,
  sortMatchesWithLiveFirst,
  deduplicateMatchups,
  isSameFixture,
} from '../utils/matchStatus';
import { LiveStreamPlayer } from '../components/player/LiveStreamPlayer';
import { streamingApiService } from '../services/streamingApiService';
import { UniversalMatchCard } from '../components/common/UniversalMatchCard';
import { isValidFixture } from '../utils/fixtureValidator';

interface LiveStreamDetailsScreenProps {
  match: DiscoverMatchup;
}

const PLAYER_HORIZONTAL_INSET = 10;

export const LiveStreamDetailsScreen: React.FC<LiveStreamDetailsScreenProps> = ({
  match,
}) => {
  const { width: windowWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const safeTop = Math.max(insets.top, 12);

  const inlinePlayerWidth = Math.max(windowWidth - PLAYER_HORIZONTAL_INSET * 2, 280);
  const inlinePlayerHeight = Math.round((inlinePlayerWidth * 9) / 16);

  const { navigate, goBack, isFullscreen, setIsFullscreen } = useAppNavigation();
  const { profile, toggleMatchReminder } = useProfile();

  const [activeMatch, setActiveMatch] = useState<DiscoverMatchup>(match);
  const [headerHeight, setHeaderHeight] = useState<number>(() => safeTop + 86);

  useEffect(() => {
    setActiveMatch(match);
  }, [match.id]);

  const [activeStreamUrl, setActiveStreamUrl] = useState<string | undefined>(activeMatch.streamUrl);
  const [activeStreams, setActiveStreams] = useState<any[] | undefined>(activeMatch.streams);
  const [isResolvingStream, setIsResolvingStream] = useState<boolean>(false);
  const [streamUnavailable, setStreamUnavailable] = useState<boolean>(false);
  const [streamRetryCount, setStreamRetryCount] = useState<number>(0);
  const [winProb, setWinProb] = useState<WinProbabilityResult | null>(null);
  const [isLoadingProb, setIsLoadingProb] = useState(false);

  const normalizedStatus = useMemo(
    () =>
      normalizeMatchStatus({
        rawStatus: activeMatch.status,
        playTime: activeMatch.playTime,
        minute: activeMatch.minute,
        sport: activeMatch.sport,
      }),
    [activeMatch.status, activeMatch.playTime, activeMatch.minute, activeMatch.sport]
  );
  const hasPlayableStream = Boolean(activeStreamUrl || (activeStreams && activeStreams.length > 0));
  const isFinished = normalizedStatus.isFinished || activeMatch.status === 'FT';
  const isLive = !isFinished && (
    normalizedStatus.isLive ||
    activeMatch.status === 'LIVE' ||
    Boolean((activeMatch as any).isLive) ||
    (activeMatch.minute !== undefined && activeMatch.minute > 0 && activeMatch.minute <= 130) ||
    Boolean(activeMatch.playTime && activeMatch.playTime.toUpperCase().includes('LIVE'))
  );
  const isReminderSet = profile.matchReminderIds.includes(activeMatch.id);

  // Dynamic contextual header artwork (genuine event art -> matched football athlete -> sport/league thumbnail)
  const [asyncArtwork, setAsyncArtwork] = useState<string | null>(() => {
    return theSportsDbService.getCachedArtwork(
      activeMatch.homeTeam.name,
      activeMatch.awayTeam.name,
      activeMatch.sport,
      activeMatch.competition,
      activeMatch.id
    );
  });

  useEffect(() => {
    let isMounted = true;
    const eventKeyMatch = theSportsDbService.buildCacheKey(
      activeMatch.homeTeam.name,
      activeMatch.awayTeam.name,
      activeMatch.sport,
      activeMatch.competition,
      activeMatch.id
    );
    const sportKeyMatch = theSportsDbService.buildCacheKey(
      activeMatch.homeTeam.name,
      activeMatch.awayTeam.name,
      activeMatch.sport,
      activeMatch.competition
    );
    const baseKeyMatch = theSportsDbService.buildCacheKey(
      activeMatch.homeTeam.name,
      activeMatch.awayTeam.name
    );

    const cached = theSportsDbService.getCachedArtwork(
      activeMatch.homeTeam.name,
      activeMatch.awayTeam.name,
      activeMatch.sport,
      activeMatch.competition,
      activeMatch.id
    );
    setAsyncArtwork(cached || null);

    const unsubscribe = theSportsDbService.subscribe((eventKey, url) => {
      if (
        isMounted &&
        url &&
        (eventKey === eventKeyMatch || eventKey === sportKeyMatch || eventKey === baseKeyMatch)
      ) {
        setAsyncArtwork(url);
      }
    });

    theSportsDbService
      .fetchEventArtwork(
        activeMatch.homeTeam.name,
        activeMatch.awayTeam.name,
        activeMatch.sport,
        (activeMatch as any).rawDate || activeMatch.kickoffDate
      )
      .then(art => {
        if (isMounted && art) {
          setAsyncArtwork(art);
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [
    activeMatch.id,
    activeMatch.homeTeam.name,
    activeMatch.awayTeam.name,
    activeMatch.sport,
    activeMatch.competition,
    activeMatch.kickoffDate,
  ]);

  const rawArtworkImage =
    activeMatch.poster ||
    (activeMatch as any).imageUrl ||
    activeMatch.matchBannerUrl ||
    null;

  const heroArtworkUrl = useMemo(() => {
    if (asyncArtwork && isGenuineEventArtwork(asyncArtwork)) return asyncArtwork;
    const resolved = resolveSportBackground(
      activeMatch.sport,
      activeMatch.competition,
      rawArtworkImage,
      activeMatch.homeTeam.name,
      activeMatch.awayTeam.name,
      activeMatch.id
    );
    if (resolved && isGenuineEventArtwork(resolved)) return resolved;
    return null;
  }, [
    asyncArtwork,
    activeMatch.sport,
    activeMatch.competition,
    rawArtworkImage,
    activeMatch.homeTeam.name,
    activeMatch.awayTeam.name,
    activeMatch.id,
  ]);

  const localFrostedSource = useMemo(() => {
    const canonicalSport = normalizeSportKey(
      activeMatch.sport,
      activeMatch.competition,
      activeMatch.homeTeam.name,
      activeMatch.awayTeam.name
    );
    if (canonicalSport === 'soccer') {
      const matchedAthlete = playerAssetService.findTeamMatchedAthlete({
        homeTeam: activeMatch.homeTeam.name,
        awayTeam: activeMatch.awayTeam.name,
        sport: activeMatch.sport,
      });
      if (matchedAthlete) {
        return matchedAthlete.source;
      }
    }
    return resolveThumbnailBackground(activeMatch.competition, activeMatch.sport);
  }, [
    activeMatch.sport,
    activeMatch.competition,
    activeMatch.homeTeam.name,
    activeMatch.awayTeam.name,
  ]);

  // Dynamic real other live matches and upcoming fixtures from catalog (synchronously pre-filled from cache)
  const [liveRelatedStreams, setLiveRelatedStreams] = useState<DiscoverMatchup[]>(() => {
    const cached = streamingApiService.getCachedLiveMatches();
    if (cached && cached.length > 0) {
      return cached
        .filter(m => m.id !== match.id && isValidFixture(m) && (m.status === 'LIVE' || m.minute > 0))
        .map(resolveLiveMatchToMatchup)
        .slice(0, 4);
    }
    return [];
  });
  const [upcomingRelatedMatches, setUpcomingRelatedMatches] = useState<DiscoverMatchup[]>(() => {
    const cached = streamingApiService.getCachedUpcomingMatches();
    if (cached && cached.length > 0) {
      return cached
        .filter(m => m.id !== match.id && isValidFixture(m))
        .map(resolveLiveMatchToMatchup)
        .slice(0, 4);
    }
    return [];
  });

  // Fetch authentic win probability directly from provider after transition settles
  useEffect(() => {
    let isCancelled = false;
    setWinProb(null);
    setIsLoadingProb(true);
    const interactionTask = InteractionManager.runAfterInteractions(() => {
      if (isCancelled) return;
      winProbabilityService
        .getWinProbability({
          matchId: activeMatch.id,
          sport: activeMatch.sport,
          competition: activeMatch.competition,
          homeTeam: activeMatch.homeTeam?.name,
          awayTeam: activeMatch.awayTeam?.name,
        })
        .then(res => {
          if (!isCancelled) {
            setWinProb(res);
            setIsLoadingProb(false);
          }
        })
        .catch(() => {
          if (!isCancelled) {
            setIsLoadingProb(false);
          }
        });
    });

    return () => {
      isCancelled = true;
      interactionTask.cancel();
    };
  }, [
    activeMatch.id,
    activeMatch.sport,
    activeMatch.competition,
    activeMatch.homeTeam?.name,
    activeMatch.awayTeam?.name,
  ]);

  useEffect(() => {
    let isMounted = true;
    const abortController = new AbortController();

    const isDirectMediaUrl =
      activeMatch.streamUrl &&
      !activeMatch.streamUrl.endsWith('.json') &&
      !activeMatch.streamUrl.includes('/stream/tv/');
    const fallbackStream = isLive && isDirectMediaUrl ? activeMatch.streamUrl : undefined;

    setActiveStreamUrl(fallbackStream);
    setActiveStreams(
      activeMatch.streams &&
      activeMatch.streams.length > 0 &&
      !activeMatch.streams[0].url.endsWith('.json')
        ? activeMatch.streams
        : fallbackStream
        ? [{ id: 'srv-primary', name: 'Server 1 (Live HD Broadcast)', url: fallbackStream }]
        : undefined
    );
    setStreamUnavailable(false);

    // Only resolve live streams if fixture is actively live and not concluded
    if (activeMatch.id && isLive && !isFinished) {
      setIsResolvingStream(true);
      const resolveWithRetry = async (attempt = 1) => {
        if (!isMounted || abortController.signal.aborted) return;
        try {
          const mirrors = await streamingApiService.resolveStreamMirrors(
            activeMatch.id,
            activeMatch.competition,
            activeMatch.homeTeam.name,
            activeMatch.awayTeam.name
          );
          if (!isMounted || abortController.signal.aborted) return;
          if (mirrors.length > 0) {
            setActiveStreams(mirrors);
            setActiveStreamUrl(mirrors[0].url);
            setIsResolvingStream(false);
            setStreamUnavailable(false);
          } else if (attempt < 2) {
            setTimeout(() => {
              if (isMounted && !abortController.signal.aborted) {
                resolveWithRetry(attempt + 1);
              }
            }, 1500);
          } else {
            setIsResolvingStream(false);
            setStreamUnavailable(true);
            streamingApiService.verifyOrEvictLiveMatch(activeMatch).catch(() => {});
          }
        } catch {
          if (attempt < 2 && isMounted && !abortController.signal.aborted) {
            setTimeout(() => {
              if (isMounted && !abortController.signal.aborted) {
                resolveWithRetry(attempt + 1);
              }
            }, 1500);
          } else if (isMounted && !abortController.signal.aborted) {
            setIsResolvingStream(false);
            setStreamUnavailable(true);
            streamingApiService.verifyOrEvictLiveMatch(activeMatch).catch(() => {});
          }
        }
      };

      resolveWithRetry(1);
    } else {
      setIsResolvingStream(false);
    }

    const relatedTask = InteractionManager.runAfterInteractions(() => {
      if (!isMounted || abortController.signal.aborted) return;

      // Dynamic Live Matches for Related Streams
      streamingApiService
        .getLiveMatches()
        .then(matches => {
          if (isMounted && matches && matches.length > 0) {
            const others = matches
              .filter(m => m.id !== activeMatch.id && isValidFixture(m) && (m.status === 'LIVE' || m.minute > 0))
              .map(resolveLiveMatchToMatchup);
            if (others.length > 0) {
              setLiveRelatedStreams(others.slice(0, 4));
            }
          }
        })
        .catch(() => {});

      // Dynamic Upcoming Matches for context / recommendation
      streamingApiService
        .getUpcomingMatches()
        .then(upcoming => {
          if (isMounted && upcoming && upcoming.length > 0) {
            const others = upcoming
              .filter(m => m.id !== activeMatch.id && isValidFixture(m))
              .map(resolveLiveMatchToMatchup);
            if (others.length > 0) {
              setUpcomingRelatedMatches(others.slice(0, 4));
            }
          }
        })
        .catch(() => {});
    });

    return () => {
      isMounted = false;
      abortController.abort();
      relatedTask.cancel();
    };
  }, [
    activeMatch.id,
    activeMatch.streamUrl,
    activeMatch.homeTeam.name,
    activeMatch.awayTeam.name,
    activeMatch.sport,
    isLive,
    isFinished,
    streamRetryCount,
  ]);

  const handleEnterFullscreen = useCallback(async () => {
    try {
      await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE);
    } catch {
      // ignore
    }
    setIsFullscreen(true);
  }, [setIsFullscreen]);

  const handleExitFullscreen = useCallback(async () => {
    try {
      await ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
    } catch {
      // ignore
    }
    setIsFullscreen(false);
  }, [setIsFullscreen]);

  const setNativeFullscreenBars = useCallback((hidden: boolean) => {
    if (Platform.OS === 'android') {
      const sysBars = NativeModules?.SystemBarsModule;
      if (sysBars && typeof sysBars.setFullscreen === 'function') {
        sysBars.setFullscreen(hidden);
        return;
      }
      // Fallback only if native module is unavailable
      StatusBar.setHidden(hidden, 'none');
      return;
    }
    StatusBar.setHidden(hidden, hidden ? 'fade' : 'none');
    if (!hidden) {
      StatusBar.setBarStyle('light-content');
    }
  }, []);

  const wasFullscreenRef = useRef(false);
  useEffect(() => {
    if (isFullscreen) {
      wasFullscreenRef.current = true;
      setNativeFullscreenBars(true);
    } else if (wasFullscreenRef.current) {
      wasFullscreenRef.current = false;
      setNativeFullscreenBars(false);
    }
  }, [isFullscreen, setNativeFullscreenBars]);

  // Unmount safety: restore portrait orientation & system bars cleanly when component unmounts
  useEffect(() => {
    return () => {
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
      setIsFullscreen(false);
      if (wasFullscreenRef.current) {
        wasFullscreenRef.current = false;
        setNativeFullscreenBars(false);
      }
    };
  }, [setIsFullscreen, setNativeFullscreenBars]);

  // Hardware Android Back button handler - cleanly exits fullscreen back to portrait
  useEffect(() => {
    const onBackPress = () => {
      if (isFullscreen) {
        handleExitFullscreen();
        return true;
      }
      return false;
    };

    const backSub = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => {
      backSub.remove();
    };
  }, [isFullscreen, handleExitFullscreen]);

  const otherMatches = useMemo(() => {
    let combined = [...liveRelatedStreams, ...upcomingRelatedMatches];
    if (combined.length === 0) {
      const fallbackLive = getAllLiveStreamMatches().filter(m => !isSameFixture(m, activeMatch));
      const fallbackUpcoming = UPCOMING_HIGHLIGHTS.filter(m => !isSameFixture(m, activeMatch));
      combined = [...fallbackLive, ...fallbackUpcoming];
    }

    // Exclude the currently opened match using canonical fixture comparison
    const filtered = combined.filter(m => !isSameFixture(m, activeMatch));

    // Deduplicate fixtures by canonical event identity
    const deduplicated = deduplicateMatchups(filtered);

    return sortMatchesWithLiveFirst(deduplicated).slice(0, 4);
  }, [liveRelatedStreams, upcomingRelatedMatches, activeMatch]);

  const resolvedHomeCrest = useMemo(() => {
    return (
      activeMatch.homeTeam.crestUrl ||
      (activeMatch as any).homeBadge ||
      getTeamCrest(activeMatch.homeTeam.name || activeMatch.homeTeam.id, activeMatch.sport)
    );
  }, [activeMatch]);

  const resolvedAwayCrest = useMemo(() => {
    return (
      activeMatch.awayTeam.crestUrl ||
      (activeMatch as any).awayBadge ||
      getTeamCrest(activeMatch.awayTeam.name || activeMatch.awayTeam.id, activeMatch.sport)
    );
  }, [activeMatch]);

  const matchTitle = useMemo(() => {
    const homeName = (activeMatch.homeTeam?.name || '').trim();
    const awayName = (activeMatch.awayTeam?.name || '').trim();
    const cleanAwayLower = awayName.toLowerCase();
    const isPlaceholderAway =
      !awayName ||
      ['opponent', 'tbd', 'tba', 'unknown', 'none', 'red corner', 'blue corner'].includes(cleanAwayLower);
    return isPlaceholderAway ? homeName : `${homeName} vs ${awayName}`;
  }, [activeMatch.homeTeam?.name, activeMatch.awayTeam?.name]);

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Watch ${matchTitle} live in Full HD on BALLIVE!`,
        title: matchTitle,
      });
    } catch {
      // User cancelled
    }
  };

  const handleOpenTeam = (
    teamSide: { id?: string; name: string; crestUrl?: string },
    fallbackCrest?: string
  ) => {
    if (!teamSide?.name) return;
    const teamObj = findTeamById(teamSide.id || teamSide.name, {
      name: teamSide.name,
      crestUrl: teamSide.crestUrl || fallbackCrest,
      sport: activeMatch.sport,
      competitionName: activeMatch.competition,
    });
    navigate({ name: 'TeamDetails', params: { team: teamObj } });
  };

  // Frosted atmospheric backdrop reaches past top nav + title down around the top rounded corners of the player
  const frostedBackdropHeight = headerHeight + Math.round(inlinePlayerHeight * 0.72);

  return (
    <View style={isFullscreen ? styles.fullscreenRoot : styles.root}>
      {/* ── 1. FROSTED CONTEXTUAL HEADER BACKDROP (Fades smoothly down into #0E0D14 behind player shoulders) ── */}
      {!isFullscreen && (
        <View
          style={[styles.frostedBackdropWrapper, { height: frostedBackdropHeight }]}
          pointerEvents="none"
        >
          <CurvedHeaderPlayerBackground
            sport={activeMatch.sport}
            screen="details"
            homeTeam={activeMatch.homeTeam.name}
            awayTeam={activeMatch.awayTeam.name}
            playerImageUrl={heroArtworkUrl}
            customSource={heroArtworkUrl ? null : localFrostedSource}
            fallbackSource={localFrostedSource}
            blurRadius={20}
            disableRotation={true}
            opacity={0.78}
            scrimVariant="frostedLive"
          />
        </View>
      )}

      {/* ── 2. TOP NAVIGATION CONTROLS & LEFT-ALIGNED MATCH TITLE OVER FROSTED BACKDROP ── */}
      {!isFullscreen && (
        <View
          style={[styles.heroHeaderChrome, { paddingTop: safeTop + 6 }]}
          onLayout={e => {
            const measured = Math.round(e.nativeEvent.layout.height);
            if (measured > 0 && Math.abs(measured - headerHeight) > 1) {
              setHeaderHeight(measured);
            }
          }}
        >
          <View style={styles.topNavRow}>
            <TouchableOpacity
              activeOpacity={0.78}
              style={styles.headerNavBtn}
              onPress={() => goBack()}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <ArrowLeft size={19} color="#FFFFFF" strokeWidth={2.4} />
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.78}
              style={styles.headerNavBtn}
              onPress={handleShare}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityRole="button"
              accessibilityLabel="Share stream"
            >
              <Share2 size={18} color="#FFFFFF" strokeWidth={2.2} />
            </TouchableOpacity>
          </View>

          <View style={styles.heroTitleWrapper}>
            <Text style={styles.heroMatchTitle} numberOfLines={2} ellipsizeMode="tail">
              {matchTitle}
            </Text>
          </View>
        </View>
      )}

      {/* ── 3. SHARP WIDESCREEN / FULLSCREEN STREAM PLAYER CONTAINER (Never blurred) ── */}
      <View
        style={
          isFullscreen
            ? styles.fullscreenPlayerWrapper
            : [
                styles.playerContainer,
                { width: inlinePlayerWidth, minHeight: inlinePlayerHeight },
              ]
        }
      >
        {isLive && hasPlayableStream && !streamUnavailable ? (
          <LiveStreamPlayer
            key={`player-${activeMatch.id}-${activeStreamUrl || 'default'}-${streamRetryCount}`}
            streamUrl={activeStreamUrl || activeMatch.streamUrl}
            streams={activeStreams || activeMatch.streams}
            isLive={isLive}
            isFullscreen={isFullscreen}
            borderRadius={isFullscreen ? 0 : 16}
            poster={resolvedHomeCrest}
            homeTeamName={activeMatch.homeTeam.name}
            awayTeamName={activeMatch.awayTeam.name}
            title={matchTitle}
            onToggleFullscreen={isFullscreen ? handleExitFullscreen : handleEnterFullscreen}
            onStreamEnded={() => {
              streamingApiService.verifyOrEvictLiveMatch(activeMatch).catch(() => {});
            }}
            style={isFullscreen ? { width: '100%', height: '100%' } : undefined}
          />
        ) : isLive && isResolvingStream ? (
          /* Short Stream Resolution Surface (Ends after ~3s if no mirrors available) */
          <View style={[styles.upcomingPlayerSurface, { minHeight: inlinePlayerHeight }]}>
            <ActivityIndicator size="small" color="#7952FC" />
          </View>
        ) : isLive ? (
          /* Explicit Offline / Ended Fallback (Zero infinite spinner) */
          <View style={[styles.upcomingPlayerSurface, { minHeight: inlinePlayerHeight }]}>
            <View style={[styles.upcomingCountdownIcon, { backgroundColor: 'rgba(239, 68, 68, 0.14)' }]}>
              <WifiOff size={28} color="#EF4444" strokeWidth={2.2} />
            </View>
            <Text style={styles.upcomingPlayerTitle}>Broadcast Ended or Offline</Text>
            <Text style={styles.upcomingPlayerSubtitle}>
              This fixture stream is unavailable or the match has concluded.
            </Text>
            <View style={styles.offlineBtnRow}>
              <TouchableOpacity
                activeOpacity={0.85}
                style={styles.remindMePill}
                onPress={() => {
                  setStreamUnavailable(false);
                  setIsResolvingStream(true);
                  setStreamRetryCount(c => c + 1);
                }}
              >
                <RefreshCw size={14} color="#FFFFFF" strokeWidth={2.3} />
                <Text style={styles.remindMePillText}>Retry</Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.85}
                style={[styles.remindMePill, { backgroundColor: '#2A2045' }]}
                onPress={() => goBack()}
              >
                <ArrowLeft size={14} color="#FFFFFF" strokeWidth={2.3} />
                <Text style={styles.remindMePillText}>Go Back</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : isFinished ? (
          /* Completed / Concluded Match Experience */
          <View style={[styles.upcomingPlayerSurface, { minHeight: inlinePlayerHeight }]}>
            <View style={[styles.upcomingCountdownIcon, { backgroundColor: 'rgba(16, 185, 129, 0.15)' }]}>
              <CheckCircle size={32} color="#10B981" strokeWidth={2.2} />
            </View>
            <Text style={styles.upcomingPlayerTitle}>Match Concluded</Text>
            <Text style={styles.upcomingPlayerSubtitle}>
              This fixture has finished. The live satellite broadcast is now offline.
            </Text>
          </View>
        ) : (
          /* Upcoming Scheduled Kickoff Experience */
          <View style={[styles.upcomingPlayerSurface, { minHeight: inlinePlayerHeight }]}>
            <View style={styles.upcomingCountdownIcon}>
              <Clock size={32} color="#7952FC" strokeWidth={2.2} />
            </View>
            <Text style={styles.upcomingPlayerTitle}>Broadcast Starts Before Kickoff</Text>
            <Text style={styles.upcomingPlayerSubtitle}>
              Live satellite coverage begins 15 minutes before {activeMatch.kickoffTime || 'kickoff'}. Set an alert to be notified when the feed connects!
            </Text>
            <TouchableOpacity
              activeOpacity={0.85}
              style={[styles.remindMePill, isReminderSet && styles.remindMePillActive]}
              onPress={() => toggleMatchReminder(activeMatch)}
            >
              {isReminderSet ? (
                <BellRing size={15} color="#FFFFFF" strokeWidth={2.4} />
              ) : (
                <Bell size={15} color="#FFFFFF" strokeWidth={2.2} />
              )}
              <Text style={styles.remindMePillText}>
                {isReminderSet ? 'Kickoff Alert Enabled' : 'Notify When Live'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {!isFullscreen && (
        <ScrollView
          style={styles.scrollView}
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* ── 4. MINIMAL WIN PROBABILITY BAR (Unboxed directly on page background) ── */}
          <WinProbabilityBar
            homeTeamId={activeMatch.homeTeam.id}
            awayTeamId={activeMatch.awayTeam.id}
            homeTeamName={activeMatch.homeTeam.name}
            awayTeamName={activeMatch.awayTeam.name}
            homeCrest={resolvedHomeCrest}
            awayCrest={resolvedAwayCrest}
            sport={activeMatch.sport}
            probabilityData={winProb}
            isLoading={isLoadingProb}
            minimal={true}
            onHomePress={() => handleOpenTeam(activeMatch.homeTeam, resolvedHomeCrest)}
            onAwayPress={() => handleOpenTeam(activeMatch.awayTeam, resolvedAwayCrest)}
          />

          {/* ── 5. MORE LIVE & UPCOMING FIXTURES (VERTICAL FULL-WIDTH LIST) ── */}
          {otherMatches.length > 0 && (
            <View style={styles.relatedSection}>
              <View style={styles.relatedSectionHeader}>
                <Text style={styles.relatedSectionTitle}>More live & upcoming matches</Text>
              </View>

              <View style={styles.relatedList}>
                {otherMatches.map(rel => (
                  <UniversalMatchCard
                    key={rel.id}
                    match={rel}
                    layout="full"
                    onPress={() => {
                      const target = determineMatchRoute(rel);
                      if (target.name === 'MatchDetails') {
                        navigate(target);
                      } else {
                        setWinProb(null);
                        setStreamRetryCount(0);
                        setActiveMatch(rel);
                      }
                    }}
                  />
                ))}
              </View>
            </View>
          )}
        </ScrollView>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Colors.background || '#0E0D14',
  },
  fullscreenRoot: {
    flex: 1,
    backgroundColor: '#000000',
  },
  frostedBackdropWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 0,
    overflow: 'hidden',
  },
  heroHeaderChrome: {
    paddingHorizontal: 16,
    paddingBottom: 10,
    zIndex: 2,
  },
  topNavRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerNavBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(18, 14, 32, 0.56)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitleWrapper: {
    marginTop: 10,
  },
  heroMatchTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.3,
    lineHeight: 24,
    textShadowColor: 'rgba(0, 0, 0, 0.45)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
  playerContainer: {
    alignSelf: 'center',
    marginTop: 2,
    marginBottom: 12,
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#000000',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255, 255, 255, 0.08)',
    zIndex: 2,
  },
  fullscreenPlayerWrapper: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#000000',
    zIndex: 99999,
  },
  scrollView: {
    flex: 1,
    zIndex: 2,
  },
  scrollContent: {
    paddingTop: 2,
    paddingBottom: 24,
  },
  upcomingPlayerSurface: {
    width: '100%',
    backgroundColor: '#181524',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    paddingVertical: 20,
  },
  upcomingCountdownIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#2A2045',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  upcomingPlayerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
    textAlign: 'center',
  },
  upcomingPlayerSubtitle: {
    fontSize: 12,
    color: '#A098B5',
    textAlign: 'center',
    lineHeight: 17,
    marginBottom: 12,
  },
  offlineBtnRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  remindMePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#7952FC',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 10,
  },
  remindMePillActive: {
    backgroundColor: '#352558',
  },
  remindMePillText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  relatedSection: {
    marginTop: 6,
    marginBottom: 24,
  },
  relatedSectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  relatedSectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  relatedList: {
    paddingHorizontal: 16,
  },
});
