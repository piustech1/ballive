import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  TouchableWithoutFeedback,
  useWindowDimensions,
  Dimensions,
  LayoutChangeEvent,
} from 'react-native';
import { WebView } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  Tv,
  RefreshCw,
  AlertTriangle,
  Radio,
  WifiOff,
} from 'lucide-react-native';
import Colors from '../../theme/colors';
import {
  FULLSCREEN_VIDEO_FIT,
  resolveFullscreenControlInsets,
} from '../../utils/playerViewport';

export interface StreamMirror {
  id: string;
  name: string;
  url: string;
}

export interface LiveStreamPlayerProps {
  streamUrl?: string;
  streams?: StreamMirror[];
  isLive?: boolean;
  poster?: string;
  title?: string;
  homeTeamName?: string;
  awayTeamName?: string;
  isFullscreen?: boolean;
  borderRadius?: number;
  onToggleFullscreen?: () => void;
  onStreamEnded?: () => void;
  style?: any;
}

export const LiveStreamPlayer: React.FC<LiveStreamPlayerProps> = ({
  streamUrl,
  streams = [],
  isLive = true,
  poster,
  title,
  homeTeamName,
  awayTeamName,
  isFullscreen = false,
  borderRadius = 0,
  onToggleFullscreen,
  onStreamEnded,
  style,
}) => {
  const webViewRef = useRef<WebView>(null);
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  // Confirmed on-device via a diagnostic readout (not a guess): useWindowDimensions() reports
  // 'window' metrics that stayed 66x24dp SMALLER than Dimensions.get('screen') while fullscreen -
  // 931x424 vs the true 997x448 physical display - even though our own immersive-mode call had
  // already hidden the system bars visually. Android's 'window' size can keep reserving space for
  // system bars in its own bookkeeping even after an app-triggered immersive transition hides them
  // at the compositor level; 'screen' always reflects the true physical display regardless of that
  // reservation state, which is what edge-to-edge fullscreen actually needs. Five earlier attempts
  // (real pixel dims on the native view, JS resize dispatch, video-element pixel nudge, remount-on-
  // isFullscreen, remount-on-settled-window-dimensions) all fed the WebView this same undersized
  // 'window' value, which is why they produced the same dead band regardless of the mechanism used
  // to apply it - the input was wrong, not the delivery.
  const [stableDims, setStableDims] = useState<{ width: number; height: number }>(() => {
    const { width, height } = Dimensions.get('screen');
    return { width, height };
  });
  useEffect(() => {
    let t: ReturnType<typeof setTimeout> | null = null;
    const settle = () => {
      const { width, height } = Dimensions.get('screen');
      setStableDims(prev => (prev.width === width && prev.height === height ? prev : { width, height }));
    };
    const sub = Dimensions.addEventListener('change', () => {
      if (t) clearTimeout(t);
      t = setTimeout(settle, 180);
    });
    settle();
    return () => {
      if (t) clearTimeout(t);
      sub.remove();
    };
  }, []);

  const fullscreenFrame = { width: stableDims.width, height: stableDims.height };
  const fullscreenControlInsets = resolveFullscreenControlInsets(insets);

  // TEMP DIAGNOSTIC - remove once the fullscreen width bug is confirmed fixed. Five straight
  // on-device fix attempts (native pixel dims, JS resize dispatch, video-element pixel nudge,
  // remount-on-isFullscreen, remount-on-settled-dimensions) have all produced the exact same
  // right-side dead band at roughly the same proportion every time - too consistent to be a
  // timing race. This surfaces the actual numbers RN is using so the next report shows which
  // layer is wrong instead of guessing again: the hook's width, the debounced width actually
  // applied to the containers, Dimensions.get('screen') (can diverge from 'window' on Android),
  // and what the outer container itself was really measured at via onLayout.
  const [measuredLayout, setMeasuredLayout] = useState({ width: 0, height: 0 });
  const onContainerLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setMeasuredLayout(prev => (prev.width === width && prev.height === height ? prev : { width, height }));
  }, []);
  const screenDims = Dimensions.get('screen');
  const [webDims, setWebDims] = useState({ innerW: 0, innerH: 0, videoW: 0, videoH: 0 });

  // Normalize server list
  const availableServers: StreamMirror[] = useMemo(() => {
    const list: StreamMirror[] = [];
    if (streams && streams.length > 0) {
      streams.forEach((s, idx) => {
        if (s.url) {
          list.push({
            id: s.id || `srv-${idx + 1}`,
            name: s.name || `Server ${idx + 1}`,
            url: s.url,
          });
        }
      });
    } else if (streamUrl) {
      list.push({
        id: 'srv-primary',
        name: 'Server 1 (HD)',
        url: streamUrl,
      });
    }
    return list;
  }, [streams, streamUrl]);

  const [selectedServerIndex, setSelectedServerIndex] = useState(0);
  const activeStream = availableServers[selectedServerIndex] || null;

  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(false);
  const [isBuffering, setIsBuffering] = useState(true);
  const [hasError, setHasError] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [retryKey, setRetryKey] = useState(0);
  // How many same-server retries we've already used up for the CURRENT server (reset whenever
  // the server actually changes). Confirmed on-device: a match with only one server/mirror had
  // zero grace period - any single transient error (a network blip loading the manifest, a slow
  // CDN response) immediately gave up and, on TV, instantly exited the player back to Home. One
  // retry of the same server before giving up costs nothing when the stream is genuinely fine.
  const sameServerRetriesRef = useRef(0);
  const MAX_SAME_SERVER_RETRIES = 1;

  // Auto-hide controls in landscape fullscreen (4 second inactivity timeout)
  const [areControlsVisible, setAreControlsVisible] = useState(true);
  const controlsTimerRef = useRef<any>(null);

  const resetControlsTimer = useCallback(() => {
    setAreControlsVisible(true);
    if (controlsTimerRef.current) {
      clearTimeout(controlsTimerRef.current);
    }
    if (isFullscreen) {
      controlsTimerRef.current = setTimeout(() => {
        setAreControlsVisible(false);
      }, 4000);
    }
  }, [isFullscreen]);

  useEffect(() => {
    resetControlsTimer();
    return () => {
      if (controlsTimerRef.current) {
        clearTimeout(controlsTimerRef.current);
      }
    };
  }, [isFullscreen, resetControlsTimer]);

  const toggleControls = () => {
    if (!isFullscreen) return;
    if (areControlsVisible) {
      if (controlsTimerRef.current) clearTimeout(controlsTimerRef.current);
      setAreControlsVisible(false);
    } else {
      resetControlsTimer();
    }
  };

  // Reset server index when stream source props change
  useEffect(() => {
    setSelectedServerIndex(0);
    setIsBuffering(true);
    setHasError(false);
    setErrorMessage('');
  }, [streamUrl, streams]);

  // Reset states when stream source changes
  useEffect(() => {
    setIsBuffering(true);
    setHasError(false);
    setErrorMessage('');
  }, [activeStream?.url, retryKey]);

  // Only a genuine server switch resets the same-server retry budget - a same-server retry
  // (retryKey bump with selectedServerIndex unchanged) must NOT reset it, or a flaky stream would
  // retry the same server forever instead of ever reaching the "no more servers" error state.
  useEffect(() => {
    sameServerRetriesRef.current = 0;
  }, [selectedServerIndex]);

  // React Native safety watchdog: never spin forever if WebView buffering hangs > 16s
  useEffect(() => {
    if (!activeStream?.url || hasError || !isBuffering) return;
    const stallWatchdog = setTimeout(() => {
      setIsBuffering(false);
      if (selectedServerIndex < availableServers.length - 1) {
        setSelectedServerIndex(prev => prev + 1);
        setIsBuffering(true);
      } else if (sameServerRetriesRef.current < MAX_SAME_SERVER_RETRIES) {
        sameServerRetriesRef.current += 1;
        setRetryKey(prev => prev + 1);
        setIsBuffering(true);
      } else {
        setHasError(true);
        setErrorMessage('Stream timed out or this match broadcast has ended.');
        onStreamEnded?.();
      }
    }, 16000);

    return () => clearTimeout(stallWatchdog);
  }, [activeStream?.url, hasError, isBuffering, selectedServerIndex, availableServers.length, onStreamEnded]);

  const handleServerChange = (index: number) => {
    if (index !== selectedServerIndex && availableServers[index]) {
      setSelectedServerIndex(index);
      setIsBuffering(true);
      setHasError(false);
    }
  };

  const handleRetry = () => {
    setHasError(false);
    setIsBuffering(true);
    setRetryKey(prev => prev + 1);
  };

  // Generate self-contained HTML5 + HLS.js player for WebView
  const playerHtml = useMemo(() => {
    const rawUrl = activeStream?.url || '';
    if (!rawUrl) return '';
    const safeUrlJson = JSON.stringify(rawUrl);
    const safePosterJson = JSON.stringify(poster || '');

    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          html, body {
            width: 100%;
            height: 100%;
            background-color: #0E0D14;
            overflow: hidden;
            display: flex;
            align-items: center;
            justify-content: center;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
          }
          #videoContainer {
            position: relative;
            width: 100%;
            height: 100%;
            display: flex;
            align-items: center;
            justify-content: center;
            background: #000000;
          }
          video {
            width: 100%;
            height: 100%;
            object-fit: ${FULLSCREEN_VIDEO_FIT};
            background: #000000;
          }
        </style>
        <script src="https://cdn.jsdelivr.net/npm/hls.js@1.5.8/dist/hls.min.js"></script>
      </head>
      <body>
        <div id="videoContainer">
          <video
            id="streamVideo"
            playsinline
            webkit-playsinline
            autoplay
            controls
            controlsList="nodownload"
          ></video>
        </div>

        <script>
          const video = document.getElementById('streamVideo');
          const initialSource = ${safeUrlJson};
          const posterVal = ${safePosterJson};
          if (posterVal) {
            video.setAttribute('poster', posterVal);
          }

          let activeHls = null;
          let watchdogTimer = null;
          let playbackStarted = false;
          let lastProgressAt = Date.now();
          let fatalNetworkRetries = 0;
          let fatalMediaRetries = 0;
          const MAX_FATAL_RETRIES = 2;

          function sendMessage(type, payload) {
            if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
              window.ReactNativeWebView.postMessage(JSON.stringify({ type, payload }));
            }
          }

          // TEMP DIAGNOSTIC - remove once the fullscreen width bug is confirmed fixed. The native
          // Android WebView surface is now confirmed correctly sized (measured via onLayout on the
          // RN side), but the video can still render narrower than that - this reports what
          // Chromium's OWN internal viewport and the video element's actual box think their size
          // is, so we can tell whether the remaining gap is inside the page's own layout engine.
          function reportDims() {
            var rect = video.getBoundingClientRect();
            sendMessage('dims', {
              innerW: window.innerWidth,
              innerH: window.innerHeight,
              videoW: Math.round(rect.width),
              videoH: Math.round(rect.height),
            });
          }
          window.addEventListener('resize', reportDims);
          setInterval(reportDims, 1000);
          reportDims();

          function stopPlaybackWithError(type, message) {
            if (watchdogTimer) {
              clearInterval(watchdogTimer);
              watchdogTimer = null;
            }
            if (activeHls) {
              try { activeHls.destroy(); } catch (e) {}
              activeHls = null;
            }
            sendMessage(type, { message });
          }

          video.addEventListener('playing', () => {
            playbackStarted = true;
            lastProgressAt = Date.now();
            sendMessage('playing');
          });
          video.addEventListener('timeupdate', () => {
            if (video.currentTime > 0) {
              playbackStarted = true;
              lastProgressAt = Date.now();
            }
          });
          video.addEventListener('waiting', () => {
            sendMessage('buffering');
          });
          video.addEventListener('ended', () => {
            stopPlaybackWithError('ended', 'This broadcast stream has ended');
          });
          video.addEventListener('error', () => {
            const err = video.error ? (video.error.message || 'Video playback error') : 'Stream offline';
            stopPlaybackWithError('error', err);
          });

          async function startStream() {
            const streamSource = initialSource;

            if (streamSource.includes('/stream/tv/') || streamSource.endsWith('.json')) {
              sendMessage('error', { message: 'Direct stream endpoint cannot play as video' });
              return;
            }

            const isWebEmbed = !streamSource.endsWith('.json') && !streamSource.includes('/stream/tv/') && (
              streamSource.includes('/watch?') ||
              streamSource.includes('/embed/') ||
              (!streamSource.includes('.m3u8') && !streamSource.includes('/manifest') && !streamSource.includes('/api/manifest') && !streamSource.includes('.ts'))
            );

            if (isWebEmbed) {
              const container = document.getElementById('videoContainer');
              if (container) {
                container.innerHTML = '';
                const frame = document.createElement('iframe');
                frame.id = 'embedFrame';
                frame.src = streamSource;
                frame.setAttribute('allow', 'autoplay; fullscreen; picture-in-picture; encrypted-media');
                frame.setAttribute('allowfullscreen', 'true');
                frame.style.cssText = 'width:100%;height:100%;border:none;background:#000;';
                container.appendChild(frame);

                let resolvedEmbed = false;
                function checkIframe() {
                  try {
                    const doc = frame.contentDocument || (frame.contentWindow && frame.contentWindow.document);
                    if (doc) {
                      const text = doc.body ? (doc.body.innerText || '') : '';
                      if (
                        text.includes('Pretty-print') ||
                        (text.startsWith('{') && text.includes('streams')) ||
                        /\b(404|not found|stream ended|offline)\b/i.test(text)
                      ) {
                        resolvedEmbed = true;
                        sendMessage('ended', { message: 'Broadcast is currently off-air' });
                        return true;
                      }
                    }
                  } catch (err) {
                    // Cross-origin embed
                  }
                  return false;
                }

                frame.addEventListener('load', () => {
                  const isOfflinePage = checkIframe();
                  if (!isOfflinePage && !resolvedEmbed) {
                    resolvedEmbed = true;
                    sendMessage('playing');
                    setTimeout(checkIframe, 800);
                  }
                });
                frame.addEventListener('error', () => {
                  resolvedEmbed = true;
                  sendMessage('error', { message: 'Failed to load player embed' });
                });
                setTimeout(() => {
                  if (!resolvedEmbed) {
                    resolvedEmbed = true;
                    sendMessage('playing');
                  }
                }, 4000);
                return;
              }
            }

            // Watchdog for continuous stalling or initial connection freeze (> 14s)
            lastProgressAt = Date.now();
            watchdogTimer = setInterval(() => {
              if (!playbackStarted) {
                if (Date.now() - lastProgressAt > 14000) {
                  stopPlaybackWithError('ended', 'Broadcast timed out or match has ended');
                }
              } else if (!video.paused && video.readyState < 3 && Date.now() - lastProgressAt > 14000) {
                stopPlaybackWithError('ended', 'Stream stalled or broadcast ended');
              }
            }, 2000);

            if (typeof Hls !== 'undefined' && Hls.isSupported()) {
              const hls = new Hls({
                enableWorker: true,
                lowLatencyMode: true,
                backBufferLength: 30,
                maxBufferLength: 30,
                manifestLoadingMaxRetry: 2,
                manifestLoadingRetryDelay: 1200,
                levelLoadingMaxRetry: 2,
                fragLoadingMaxRetry: 2,
                // Never pick a lower rendition just because the <video> element itself is small -
                // on TV the element is the whole screen anyway, but on mobile/portrait posters this
                // previously meant ABR could lock to a low level before the user ever goes fullscreen.
                capLevelToPlayerSize: false,
              });
              activeHls = hls;

              hls.loadSource(streamSource);
              hls.attachMedia(video);

              hls.on(Hls.Events.MANIFEST_PARSED, function () {
                video.play().catch(function(e) {
                  console.log('Autoplay deferred:', e);
                });
              });

              hls.on(Hls.Events.ERROR, function (event, data) {
                if (!data.fatal) return;
                const httpCode = data.response ? data.response.code : 0;
                if (httpCode === 404 || httpCode === 410) {
                  stopPlaybackWithError('ended', 'Broadcast has ended or stream unavailable');
                  return;
                }
                if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
                  fatalNetworkRetries++;
                  if (fatalNetworkRetries <= MAX_FATAL_RETRIES) {
                    hls.startLoad();
                  } else {
                    stopPlaybackWithError('ended', 'Feed ended or network connection lost');
                  }
                } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
                  fatalMediaRetries++;
                  if (fatalMediaRetries <= MAX_FATAL_RETRIES) {
                    hls.recoverMediaError();
                  } else {
                    stopPlaybackWithError('error', 'Playback interrupted by stream error');
                  }
                } else {
                  stopPlaybackWithError('error', 'Feed offline or satellite signal unavailable');
                }
              });
            } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
              video.src = streamSource;
              video.addEventListener('loadedmetadata', function () {
                video.play().catch(function(e) {
                  console.log('Native autoplay blocked:', e);
                });
              });
            } else {
              stopPlaybackWithError('error', 'HLS streaming not supported in this environment.');
            }
          }

          startStream();
        </script>
      </body>
      </html>
    `;
  }, [activeStream?.url, poster, retryKey]);

  const handleMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'playing') {
        setIsBuffering(false);
        setIsPlaying(true);
        setHasError(false);
      } else if (data.type === 'buffering') {
        setIsBuffering(true);
      } else if (data.type === 'dims') {
        setWebDims(data.payload);
      } else if (data.type === 'error' || data.type === 'ended') {
        setIsBuffering(false);
        if (selectedServerIndex < availableServers.length - 1) {
          setSelectedServerIndex(prev => prev + 1);
          setIsBuffering(true);
        } else if (data.type === 'error' && sameServerRetriesRef.current < MAX_SAME_SERVER_RETRIES) {
          // 'ended' is a deliberate signal the broadcast is genuinely over - never retry that one,
          // only a real 'error' (manifest load hiccup, transient network blip, etc.).
          sameServerRetriesRef.current += 1;
          setRetryKey(prev => prev + 1);
          setIsBuffering(true);
        } else {
          setHasError(true);
          setErrorMessage(data.payload?.message || 'Broadcast stream has ended or is offline');
          onStreamEnded?.();
        }
      }
    } catch {
      // ignore
    }
  };

  // If no stream source is available or stream is flagged offline
  const isOffline = !activeStream || !activeStream.url || hasError;
  const effectiveRadius = !isFullscreen && borderRadius > 0 ? borderRadius : 0;

  return (
    <View
      testID="live-stream-player"
      onLayout={onContainerLayout}
      style={[
        styles.container,
        effectiveRadius > 0 && { borderRadius: effectiveRadius, overflow: 'hidden' },
        isFullscreen && styles.fullscreenContainer,
        style,
        isFullscreen && fullscreenFrame,
      ]}
    >
      {isFullscreen && (
        <View pointerEvents="none" style={styles.debugDimsOverlay}>
          <Text style={styles.debugDimsText}>
            {`hook ${Math.round(windowWidth)}x${Math.round(windowHeight)}\n` +
              `stable ${Math.round(stableDims.width)}x${Math.round(stableDims.height)}\n` +
              `screen ${Math.round(screenDims.width)}x${Math.round(screenDims.height)}\n` +
              `laidout ${Math.round(measuredLayout.width)}x${Math.round(measuredLayout.height)}\n` +
              `webInner ${webDims.innerW}x${webDims.innerH}\n` +
              `webVideo ${webDims.videoW}x${webDims.videoH}`}
          </Text>
        </View>
      )}
      {/* ── 1. WIDESCREEN 16:9 VIDEO VIEWPORT ── */}
      <View
        style={[
          styles.videoViewport,
          effectiveRadius > 0 && { borderRadius: effectiveRadius },
          isFullscreen && styles.fullscreenViewport,
          isFullscreen && fullscreenFrame,
        ]}
      >
        {!isOffline ? (
          <View style={[StyleSheet.absoluteFill, isFullscreen && fullscreenFrame]}>
            <WebView
              key={`webview-${activeStream?.url || 'none'}-${selectedServerIndex}-${retryKey}-${isFullscreen ? `fs-${Math.round(stableDims.width)}x${Math.round(stableDims.height)}` : 'inline'}`}
              ref={webViewRef}
              originWhitelist={['*']}
              source={{ html: playerHtml, baseUrl: 'https://s-u.in/' }}
              userAgent="Mozilla/5.0 (Linux; Android 14; Mobile) AppleWebKit/537.36 Chrome/124.0.0.0 Mobile Safari/537.36"
              style={[
                styles.webView,
                effectiveRadius > 0 && { borderRadius: effectiveRadius },
                // Percentage-based width/height alone isn't enough here: when fullscreen is
                // entered via an orientation lock (configChanges, so the Activity itself is
                // never recreated), Android's own WebView surface has a well-documented history
                // of not reliably re-measuring its internal Chromium content from a resized
                // parent's percentage-resolved layout alone, leaving the video rendered at its
                // pre-rotation width with a dead region on the right. Setting the explicit real
                // pixel dimensions directly on the WebView itself (not just its ancestors) forces
                // that native re-measure every time, with no percentage-resolution hop to fail.
                isFullscreen && fullscreenFrame,
              ]}
              javaScriptEnabled={true}
              domStorageEnabled={true}
              allowsInlineMediaPlayback={true}
              mediaPlaybackRequiresUserAction={false}
              mixedContentMode="always"
              onMessage={handleMessage}
              onError={() => {
                setIsBuffering(false);
                setHasError(true);
                setErrorMessage('Failed to load video stream feed');
                onStreamEnded?.();
              }}
            />

            {/* Buffering Indicator Overlay (Subtle centered spinner, capped by 14-16s watchdog) */}
            {isBuffering && (
              <View style={styles.bufferingOverlay} pointerEvents="none">
                <ActivityIndicator size="small" color="#7952FC" />
              </View>
            )}
          </View>
        ) : (
          /* ── STREAM OFFLINE / ENDED BACKDROP ── */
          <View style={styles.offlineSurface}>
            <View style={styles.offlineIconRing}>
              <WifiOff size={28} color="#EF4444" strokeWidth={2.2} />
            </View>
            <Text style={styles.offlineTitle}>Broadcast Ended or Offline</Text>
            <Text style={styles.offlineSubtitle}>
              {errorMessage || 'Satellite feed is offline or this fixture has concluded.'}
            </Text>

            <View style={styles.offlineActionRow}>
              <TouchableOpacity
                activeOpacity={0.8}
                style={styles.retryBtn}
                onPress={handleRetry}
              >
                <RefreshCw size={14} color="#FFFFFF" strokeWidth={2.4} />
                <Text style={styles.retryBtnText}>Retry</Text>
              </TouchableOpacity>

              {availableServers.length > 1 && (
                <TouchableOpacity
                  activeOpacity={0.8}
                  style={styles.switchServerBtn}
                  onPress={() => {
                    const nextIdx = (selectedServerIndex + 1) % availableServers.length;
                    handleServerChange(nextIdx);
                  }}
                >
                  <Tv size={14} color="#7952FC" strokeWidth={2.2} />
                  <Text style={styles.switchServerBtnText}>Next Mirror</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        )}

        {/* ── FLOATING CONTROLS (UNOBTRUSIVE FULLSCREEN TOGGLE & AUTO-HIDE) ── */}
        <View
          testID="player-top-controls"
          style={[
            styles.topOverlay,
            isFullscreen && styles.topOverlayFullscreen,
            isFullscreen && {
              top: fullscreenControlInsets.top,
              left: fullscreenControlInsets.left,
              right: fullscreenControlInsets.right,
            },
            isFullscreen && !areControlsVisible && { opacity: 0.35 },
          ]}
          pointerEvents="box-none"
        >
          {isFullscreen && title && areControlsVisible ? (
            <View style={styles.fullscreenTitleBadge}>
              <Text style={styles.fullscreenTitleText} numberOfLines={1}>
                {title}
              </Text>
            </View>
          ) : (
            <View style={{ flex: 1 }} />
          )}

          {isFullscreen && availableServers.length > 1 && areControlsVisible && (
            <TouchableOpacity
              activeOpacity={0.8}
              style={styles.fullscreenMirrorPill}
              onPress={() => {
                resetControlsTimer();
                const nextIdx = (selectedServerIndex + 1) % availableServers.length;
                handleServerChange(nextIdx);
              }}
            >
              <Tv size={13} color="#FFFFFF" strokeWidth={2.2} />
              <Text style={styles.fullscreenMirrorText}>
                {availableServers[selectedServerIndex]?.name || 'Next Mirror'}
              </Text>
            </TouchableOpacity>
          )}

          {onToggleFullscreen && (
            <TouchableOpacity
              activeOpacity={0.8}
              style={[styles.fullscreenBtn, isFullscreen && styles.fullscreenBtnActive]}
              onPress={() => {
                resetControlsTimer();
                onToggleFullscreen();
              }}
              accessibilityLabel={isFullscreen ? 'Exit full screen' : 'Full screen'}
            >
              {isFullscreen ? (
                <Minimize2 size={20} color="#FFFFFF" strokeWidth={2.4} />
              ) : (
                <Maximize2 size={18} color="#FFFFFF" strokeWidth={2.4} />
              )}
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    backgroundColor: '#000000',
  },
  debugDimsOverlay: {
    position: 'absolute',
    top: 4,
    left: 4,
    zIndex: 9999,
    elevation: 9999,
    backgroundColor: 'rgba(255,0,0,0.75)',
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 4,
  },
  debugDimsText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontFamily: Platform.OS === 'android' ? 'monospace' : 'Courier',
  },
  fullscreenContainer: {
    flex: 1,
    width: '100%',
    height: '100%',
    borderRadius: 0,
  },
  videoViewport: {
    width: '100%',
    aspectRatio: 16 / 9,
    backgroundColor: '#000000',
    position: 'relative',
    overflow: 'hidden',
  },
  fullscreenViewport: {
    width: '100%',
    height: '100%',
    aspectRatio: undefined,
    borderRadius: 0,
  },
  webView: {
    flex: 1,
    backgroundColor: '#000000',
  },
  bufferingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(10, 8, 18, 0.45)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  offlineSurface: {
    flex: 1,
    backgroundColor: '#151322',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    gap: 6,
  },
  offlineIconRing: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  offlineTitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  offlineSubtitle: {
    color: '#A098B5',
    fontSize: 11.5,
    textAlign: 'center',
    lineHeight: 16,
    maxWidth: 280,
  },
  offlineActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#7952FC',
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 16,
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '700',
  },
  switchServerBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(121, 82, 252, 0.15)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 16,
  },
  switchServerBtnText: {
    color: '#7952FC',
    fontSize: 11.5,
    fontWeight: '600',
  },
  topOverlay: {
    position: 'absolute',
    top: 10,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    zIndex: 20,
  },
  topOverlayFullscreen: {
    top: 16,
    left: 20,
    right: 20,
  },
  fullscreenTitleBadge: {
    backgroundColor: 'rgba(14, 13, 20, 0.75)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    maxWidth: '55%',
    marginRight: 10,
  },
  fullscreenTitleText: {
    color: '#ECE6F0',
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  fullscreenMirrorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(121, 82, 252, 0.85)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    marginRight: 10,
  },
  fullscreenMirrorText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  liveIndicatorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#EF4444',
    paddingHorizontal: 8,
    paddingVertical: 3.5,
    borderRadius: 6,
  },
  pulsingDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#FFFFFF',
  },
  liveIndicatorText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  fullscreenBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(14, 13, 20, 0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullscreenBtnActive: {
    backgroundColor: 'rgba(121, 82, 252, 0.85)',
  },
  fullscreenMirrorBar: {
    position: 'absolute',
    bottom: 12,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(14, 13, 20, 0.85)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    zIndex: 20,
  },
  // Seamless Dock Bar directly below 16:9 video frame
  dockBar: {
    height: 38,
    backgroundColor: '#161324',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.05)',
  },
  dockLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dockLabel: {
    color: '#A098B5',
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  dockSegmentGroup: {
    flexDirection: 'row',
    backgroundColor: '#1E192D',
    borderRadius: 8,
    padding: 2,
    gap: 3,
  },
  dockSegment: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  dockSegmentActive: {
    backgroundColor: '#7952FC',
  },
  dockSegmentText: {
    color: '#A098B5',
    fontSize: 10.5,
    fontWeight: '600',
  },
  dockSegmentTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
