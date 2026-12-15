import KeyEvent from 'react-native-keyevent';

export type TVDirection = 'up' | 'down' | 'left' | 'right';
export type TVKeyEvent = { type: 'direction'; direction: TVDirection } | { type: 'select' };

type Listener = (e: TVKeyEvent) => void;

const DIRECTION_CODES: Record<number, TVDirection> = {
  19: 'up', // KEYCODE_DPAD_UP
  20: 'down', // KEYCODE_DPAD_DOWN
  21: 'left', // KEYCODE_DPAD_LEFT
  22: 'right', // KEYCODE_DPAD_RIGHT
};
const SELECT_CODES = new Set([23, 66, 160, 96]); // DPAD_CENTER, ENTER, MEDIA_PLAY_PAUSE, BUTTON_A

const listeners = new Set<Listener>();
let started = false;

/**
 * Single global subscription to the native key stream (MainActivity.kt forwards every
 * onKeyDown to this module). Screens subscribe via `subscribeTVKey` instead of each calling
 * KeyEvent.onKeyDownListener directly, since that API only supports one active listener —
 * fanning it out here lets every mounted TV screen listen independently without stomping
 * on each other.
 */
export function startTVKeyBus() {
  if (started) return;
  started = true;
  KeyEvent.onKeyDownListener((keyEvent: { keyCode: number; action: number }) => {
    if (keyEvent.action !== 0) return; // ACTION_DOWN only — ignore repeats' key-up noise
    const direction = DIRECTION_CODES[keyEvent.keyCode];
    if (direction) {
      listeners.forEach(l => l({ type: 'direction', direction }));
      return;
    }
    if (SELECT_CODES.has(keyEvent.keyCode)) {
      listeners.forEach(l => l({ type: 'select' }));
    }
  });
}

export function subscribeTVKey(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
