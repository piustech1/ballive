import { act, renderHook } from '@testing-library/react-native';
import {
  enterFullscreenMode,
  exitFullscreenMode,
} from '../../services/fullscreenModeService';
import { useFullscreenPlayback } from '../useFullscreenPlayback';

jest.mock('../../services/fullscreenModeService', () => ({
  enterFullscreenMode: jest.fn(() => Promise.resolve()),
  exitFullscreenMode: jest.fn(() => Promise.resolve()),
}));

const enterFullscreenModeMock = enterFullscreenMode as jest.Mock;
const exitFullscreenModeMock = exitFullscreenMode as jest.Mock;

function renderControls(initialFullscreen: boolean) {
  const setIsFullscreen = jest.fn();
  const hook = renderHook(
    ({ isFullscreen }: { isFullscreen: boolean }) =>
      useFullscreenPlayback({ isFullscreen, setIsFullscreen }),
    { initialProps: { isFullscreen: initialFullscreen } }
  );
  return { ...hook, setIsFullscreen };
}

describe('useFullscreenPlayback', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('enters fullscreen through the shared display-mode service', async () => {
    const { result, setIsFullscreen } = renderControls(false);

    await act(async () => {
      await result.current.enterFullscreen();
    });

    expect(enterFullscreenModeMock).toHaveBeenCalledTimes(1);
    expect(setIsFullscreen).toHaveBeenCalledWith(true);
  });

  it('does not enqueue a second orientation lock on a double tap', async () => {
    const { result } = renderControls(false);

    await act(async () => {
      await Promise.all([
        result.current.enterFullscreen(),
        result.current.enterFullscreen(),
      ]);
    });

    expect(enterFullscreenModeMock).toHaveBeenCalledTimes(1);
  });

  it('exits fullscreen through the shared display-mode service', async () => {
    const { result, setIsFullscreen } = renderControls(true);

    await act(async () => {
      await result.current.exitFullscreen();
    });

    expect(exitFullscreenModeMock).toHaveBeenCalledTimes(1);
    expect(setIsFullscreen).toHaveBeenCalledWith(false);
  });

  it('toggles from fullscreen back to inline', async () => {
    const { result, rerender, setIsFullscreen } = renderControls(false);

    await act(async () => {
      await result.current.toggleFullscreen();
    });
    rerender({ isFullscreen: true });

    await act(async () => {
      await result.current.toggleFullscreen();
    });

    expect(enterFullscreenModeMock).toHaveBeenCalledTimes(1);
    expect(exitFullscreenModeMock).toHaveBeenCalledTimes(1);
    expect(setIsFullscreen).toHaveBeenNthCalledWith(1, true);
    expect(setIsFullscreen).toHaveBeenNthCalledWith(2, false);
  });

  it('does not exit twice when already inline', async () => {
    const { result } = renderControls(false);

    await act(async () => {
      await result.current.exitFullscreen();
    });

    expect(exitFullscreenModeMock).not.toHaveBeenCalled();
  });

  it('restores portrait and bars when the player unmounts while fullscreen', () => {
    const { unmount, setIsFullscreen } = renderControls(true);

    unmount();

    expect(exitFullscreenModeMock).toHaveBeenCalledTimes(1);
    expect(setIsFullscreen).toHaveBeenCalledWith(false);
  });

  it('leaves display mode untouched when an inline player unmounts', () => {
    const { unmount } = renderControls(false);

    unmount();

    expect(exitFullscreenModeMock).not.toHaveBeenCalled();
  });
});
