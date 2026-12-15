import React from 'react';
import { StyleSheet } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import { LiveStreamPlayer } from '../LiveStreamPlayer';

jest.mock('react-native-webview', () => {
  const ReactLib = require('react');
  const { View } = require('react-native');
  return {
    WebView: ReactLib.forwardRef((props: any, ref: any) =>
      ReactLib.createElement(View, {
        ...props,
        ref,
        testID: props.testID || 'stream-webview',
      })
    ),
  };
});

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 30, left: 40, right: 10, bottom: 0 }),
}));

// Landscape phone window after the fullscreen rotation.
jest.mock('react-native/Libraries/Utilities/useWindowDimensions', () => ({
  __esModule: true,
  default: () => ({ width: 2400, height: 1080, scale: 2.75, fontScale: 1 }),
}));

jest.mock('lucide-react-native', () => {
  const ReactLib = require('react');
  const { View } = require('react-native');
  const Icon = () => ReactLib.createElement(View);
  return {
    Play: Icon,
    Pause: Icon,
    Volume2: Icon,
    VolumeX: Icon,
    Maximize2: Icon,
    Minimize2: Icon,
    Tv: Icon,
    RefreshCw: Icon,
    AlertTriangle: Icon,
    Radio: Icon,
    WifiOff: Icon,
  };
});

const SERVERS = [
  { id: 's1', name: 'Server 1 (HD)', url: 'https://example.com/one.m3u8' },
  { id: 's2', name: 'Server 2', url: 'https://example.com/two.m3u8' },
];

const TITLE = 'Hull City vs Tottenham';

describe('LiveStreamPlayer fullscreen controls', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('keeps broadcast video letterboxed instead of cropping it', () => {
    const { getByTestId } = render(
      <LiveStreamPlayer isFullscreen streams={SERVERS} title={TITLE} />
    );

    const html = getByTestId('stream-webview').props.source.html as string;
    expect(html).toContain('object-fit: contain');
    expect(html).not.toContain('object-fit: cover');
  });

  it('exits fullscreen from the player control', () => {
    const onToggleFullscreen = jest.fn();
    const { getByLabelText } = render(
      <LiveStreamPlayer
        isFullscreen
        streams={SERVERS}
        title={TITLE}
        onToggleFullscreen={onToggleFullscreen}
      />
    );

    fireEvent.press(getByLabelText('Exit full screen'));

    expect(onToggleFullscreen).toHaveBeenCalledTimes(1);
  });

  it('offers the enter-fullscreen control while inline', () => {
    const onToggleFullscreen = jest.fn();
    const { getByLabelText } = render(
      <LiveStreamPlayer
        streams={SERVERS}
        title={TITLE}
        onToggleFullscreen={onToggleFullscreen}
      />
    );

    fireEvent.press(getByLabelText('Full screen'));

    expect(onToggleFullscreen).toHaveBeenCalledTimes(1);
  });

  it('offsets fullscreen chrome by the safe-area cutout insets', () => {
    const { getByTestId } = render(
      <LiveStreamPlayer isFullscreen streams={SERVERS} title={TITLE} />
    );

    const style = StyleSheet.flatten(getByTestId('player-top-controls').props.style);

    expect(style).toMatchObject({ top: 38, left: 52, right: 22 });
  });

  it('sizes the fullscreen surface from the live landscape window metrics', () => {
    const { getByTestId } = render(
      <LiveStreamPlayer isFullscreen streams={SERVERS} title={TITLE} />
    );

    const style = StyleSheet.flatten(getByTestId('live-stream-player').props.style);

    expect(style).toMatchObject({ width: 2400, height: 1080 });
  });

  it('leaves the inline player on percentage sizing', () => {
    const { getByTestId } = render(
      <LiveStreamPlayer streams={SERVERS} title={TITLE} />
    );

    const style = StyleSheet.flatten(getByTestId('live-stream-player').props.style);

    expect(style.width).toBe('100%');
    expect(style.height).toBeUndefined();
  });

  it('switches mirrors in fullscreen while staying in fullscreen', () => {
    const onToggleFullscreen = jest.fn();
    const { getByText, getByTestId } = render(
      <LiveStreamPlayer
        isFullscreen
        streams={SERVERS}
        title={TITLE}
        onToggleFullscreen={onToggleFullscreen}
      />
    );

    expect(getByText('Server 1 (HD)')).toBeTruthy();

    fireEvent.press(getByText('Server 1 (HD)'));

    expect(getByText('Server 2')).toBeTruthy();
    expect(onToggleFullscreen).not.toHaveBeenCalled();
    expect(getByTestId('stream-webview').props.source.html).toContain('two.m3u8');
  });

  it('auto-hides fullscreen chrome after four seconds of inactivity', () => {
    jest.useFakeTimers();

    const { getByText, queryByText } = render(
      <LiveStreamPlayer isFullscreen streams={SERVERS} title={TITLE} />
    );

    expect(getByText(TITLE)).toBeTruthy();

    act(() => {
      jest.advanceTimersByTime(4000);
    });

    expect(queryByText(TITLE)).toBeNull();
  });
});
