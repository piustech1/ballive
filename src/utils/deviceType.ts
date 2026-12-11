import * as Device from 'expo-device';

let cachedIsTV: boolean | null = null;

/**
 * Android's UiModeManager reports DeviceType.TV for real TV hardware (Google TV / Fire TV / any
 * Android TV box) — this is the same signal Android itself uses to decide what shows in the
 * Leanback launcher, so it's authoritative rather than a screen-size heuristic.
 */
export function isTVDevice(): boolean {
  if (cachedIsTV !== null) return cachedIsTV;
  cachedIsTV = Device.deviceType === Device.DeviceType.TV;
  return cachedIsTV;
}
