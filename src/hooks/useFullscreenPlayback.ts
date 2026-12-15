import { useCallback, useEffect, useRef } from 'react';
import {
  enterFullscreenMode,
  exitFullscreenMode,
} from '../services/fullscreenModeService';

interface UseFullscreenPlaybackOptions {
  isFullscreen: boolean;
  setIsFullscreen: (value: boolean) => void;
}

export interface FullscreenPlaybackControls {
  enterFullscreen: () => Promise<void>;
  exitFullscreen: () => Promise<void>;
  toggleFullscreen: () => Promise<void>;
}

/**
 * Drives the global fullscreen flag together with the display-mode service.
 *
 * The hook deliberately owns no navigation: hardware back and route changes
 * are handled centrally in NavigationContext, which calls the same service.
 * Unmount is the last safety net so a destroyed player can never leave the
 * app rotated or the system bars hidden.
 */
export function useFullscreenPlayback({
  isFullscreen,
  setIsFullscreen,
}: UseFullscreenPlaybackOptions): FullscreenPlaybackControls {
  const isFullscreenRef = useRef(isFullscreen);
  isFullscreenRef.current = isFullscreen;

  const enterFullscreen = useCallback(async () => {
    if (isFullscreenRef.current) return;
    // Guard rapid double taps while the orientation lock is in flight.
    isFullscreenRef.current = true;
    try {
      await enterFullscreenMode();
    } finally {
      // The UI must reach fullscreen even if a native side effect failed;
      // otherwise the player would be stranded with no way back.
      setIsFullscreen(true);
    }
  }, [setIsFullscreen]);

  const exitFullscreen = useCallback(async () => {
    if (!isFullscreenRef.current) return;
    isFullscreenRef.current = false;
    try {
      await exitFullscreenMode();
    } finally {
      setIsFullscreen(false);
    }
  }, [setIsFullscreen]);

  const toggleFullscreen = useCallback(async () => {
    if (isFullscreenRef.current) {
      await exitFullscreen();
    } else {
      await enterFullscreen();
    }
  }, [enterFullscreen, exitFullscreen]);

  useEffect(() => {
    return () => {
      if (!isFullscreenRef.current) return;
      isFullscreenRef.current = false;
      setIsFullscreen(false);
      void exitFullscreenMode();
    };
  }, [setIsFullscreen]);

  return { enterFullscreen, exitFullscreen, toggleFullscreen };
}
