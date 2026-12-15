import type * as ReactNativeModule from 'react-native';
import type * as ScreenOrientationModule from 'expo-screen-orientation';
import type * as FullscreenModeServiceModule from '../fullscreenModeService';

jest.mock('react-native', () => ({
  NativeModules: {
    SystemBarsModule: { setFullscreen: jest.fn() },
  },
  Platform: { OS: 'android' },
  StatusBar: { setHidden: jest.fn(), setBarStyle: jest.fn() },
}));

jest.mock('expo-screen-orientation', () => ({
  OrientationLock: { LANDSCAPE: 'LANDSCAPE', PORTRAIT_UP: 'PORTRAIT_UP' },
  lockAsync: jest.fn(),
}));

describe('fullscreenModeService', () => {
  let reactNative: typeof ReactNativeModule;
  let screenOrientation: typeof ScreenOrientationModule;
  let service: typeof FullscreenModeServiceModule;
  let setFullscreen: jest.Mock;

  beforeEach(() => {
    jest.resetModules();
    reactNative = require('react-native');
    screenOrientation = require('expo-screen-orientation');
    service = require('../fullscreenModeService');

    (screenOrientation.lockAsync as jest.Mock).mockResolvedValue(undefined);
    setFullscreen = (reactNative.NativeModules as any).SystemBarsModule.setFullscreen;
  });

  it('enters landscape fullscreen and hides the system bars', async () => {
    await service.enterFullscreenMode();

    expect(screenOrientation.lockAsync).toHaveBeenCalledWith(
      screenOrientation.OrientationLock.LANDSCAPE
    );
    expect(setFullscreen).toHaveBeenNthCalledWith(1, true);
    expect(setFullscreen).toHaveBeenLastCalledWith(true);
    expect(service.getRequestedPlaybackDisplayMode()).toBe('fullscreen');
  });

  it('restores portrait and shows the system bars on exit', async () => {
    await service.exitFullscreenMode();

    expect(screenOrientation.lockAsync).toHaveBeenCalledWith(
      screenOrientation.OrientationLock.PORTRAIT_UP
    );
    expect(setFullscreen).toHaveBeenNthCalledWith(1, false);
    expect(setFullscreen).toHaveBeenLastCalledWith(false);
    expect(service.getRequestedPlaybackDisplayMode()).toBe('inline');
  });

  it('serializes a rapid enter then exit so the app finishes inline in portrait', async () => {
    const entering = service.enterFullscreenMode();
    const exiting = service.exitFullscreenMode();

    expect(service.getRequestedPlaybackDisplayMode()).toBe('inline');
    await Promise.all([entering, exiting]);

    expect(
      (screenOrientation.lockAsync as jest.Mock).mock.calls.map(([lock]) => lock)
    ).toEqual([
      screenOrientation.OrientationLock.LANDSCAPE,
      screenOrientation.OrientationLock.PORTRAIT_UP,
    ]);

    const barStates = setFullscreen.mock.calls.map(([hidden]) => hidden);
    expect(barStates).toEqual([true, false, false]);
    expect(barStates[barStates.length - 1]).toBe(false);
  });

  it('keeps the requested mode stable when the orientation lock fails', async () => {
    (screenOrientation.lockAsync as jest.Mock).mockRejectedValueOnce(
      new Error('orientation unsupported')
    );

    await expect(service.enterFullscreenMode()).resolves.toBeUndefined();
    expect(service.getRequestedPlaybackDisplayMode()).toBe('fullscreen');
  });

  it('falls back to the StatusBar API when the native bars module is unavailable', async () => {
    delete (reactNative.NativeModules as any).SystemBarsModule;

    await service.enterFullscreenMode();

    expect(reactNative.StatusBar.setHidden).toHaveBeenCalledWith(true, 'none');
  });
});
