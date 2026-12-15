/**
 * Fullscreen video always fills the screen edge-to-edge, cropping the minimum necessary off the
 * top/bottom or sides when a source's native aspect ratio doesn't match the device - no black
 * bars, ever, matching standard fullscreen behavior (YouTube, Netflix, Twitch).
 * Keep this as the single source of truth for the player HTML.
 */
export const FULLSCREEN_VIDEO_FIT = 'cover' as const;

export interface SafeAreaInsetsLike {
  top: number;
  left: number;
  right: number;
}

export interface FullscreenControlInsets {
  top: number;
  left: number;
  right: number;
}

/**
 * Fullscreen chrome must clear display cutouts and rounded corners.
 * The baseline keeps the previous non-cutout spacing.
 */
export function resolveFullscreenControlInsets(
  insets: SafeAreaInsetsLike
): FullscreenControlInsets {
  return {
    top: Math.max(insets.top, 8) + 8,
    left: Math.max(insets.left, 8) + 12,
    right: Math.max(insets.right, 8) + 12,
  };
}
