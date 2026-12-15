/**
 * Broadcast video is always letterboxed, never cropped or stretched.
 * Keep this as the single source of truth for the player HTML.
 */
export const FULLSCREEN_VIDEO_FIT = 'contain' as const;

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
