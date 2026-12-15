import { NativeModules, Platform, StatusBar } from 'react-native';
import * as ScreenOrientation from 'expo-screen-orientation';
import { isTVDevice } from '../utils/deviceType';

/**
 * Single owner of playback display-mode side effects.
 *
 * Every fullscreen entry/exit path (player button, hardware back, navigation,
 * screen unmount) must go through this service so orientation locks and
 * immersive system bars can never get out of sync with each other.
 *
 * All calls are serialized: a fast enter -> exit sequence still finishes in
 * portrait with the system bars visible.
 */

export type PlaybackDisplayMode = 'inline' | 'fullscreen';

const SYSTEM_BARS_MODULE = 'SystemBarsModule';

let requestedMode: PlaybackDisplayMode = 'inline';
let orientationQueue: Promise<void> = Promise.resolve();

function setNativeSystemBarsHidden(hidden: boolean): void {
  if (Platform.OS === 'android') {
    const systemBars = NativeModules?.[SYSTEM_BARS_MODULE];
    if (systemBars && typeof systemBars.setFullscreen === 'function') {
      systemBars.setFullscreen(hidden);
      return;
    }
    // Fallback only if the native immersive module is unavailable.
    StatusBar.setHidden(hidden, 'none');
    return;
  }

  StatusBar.setHidden(hidden, hidden ? 'fade' : 'none');
  if (!hidden) {
    StatusBar.setBarStyle('light-content');
  }
}

/**
 * Serializes orientation requests. Without this, a fast enter -> exit tap can
 * resolve the landscape lock after the portrait lock and leave the app rotated.
 *
 * A TV's display is physically fixed landscape — requesting a PORTRAIT_UP lock there
 * doesn't rotate anything, it makes Android constrain the Activity's laid-out window to
 * a portrait-shaped sub-region of the landscape screen, which reads as the whole app
 * suddenly shrinking to a small preview. TV never needs an orientation lock at all, so
 * this is a no-op there.
 */
function lockOrientation(lock: ScreenOrientation.OrientationLock): Promise<void> {
  if (isTVDevice()) return Promise.resolve();

  orientationQueue = orientationQueue
    .catch(() => undefined)
    .then(() => ScreenOrientation.lockAsync(lock))
    .then(() => undefined)
    .catch(() => undefined);

  return orientationQueue;
}

export async function enterFullscreenMode(): Promise<void> {
  requestedMode = 'fullscreen';
  // Hide immediately so the transition starts immersive, then re-apply after
  // the rotation settles in case the configuration change reset the bars.
  setNativeSystemBarsHidden(true);
  await lockOrientation(ScreenOrientation.OrientationLock.LANDSCAPE);
  if (requestedMode === 'fullscreen') {
    setNativeSystemBarsHidden(true);
  }
}

export async function exitFullscreenMode(): Promise<void> {
  requestedMode = 'inline';
  // Restore bars immediately, then re-apply after rotating back to portrait.
  setNativeSystemBarsHidden(false);
  await lockOrientation(ScreenOrientation.OrientationLock.PORTRAIT_UP);
  if (requestedMode === 'inline') {
    setNativeSystemBarsHidden(false);
  }
}

export function getRequestedPlaybackDisplayMode(): PlaybackDisplayMode {
  return requestedMode;
}
