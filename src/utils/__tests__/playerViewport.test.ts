import {
  FULLSCREEN_VIDEO_FIT,
  resolveFullscreenControlInsets,
} from '../playerViewport';

describe('playerViewport', () => {
  describe('resolveFullscreenControlInsets', () => {
    it('keeps the previous spacing when there is no cutout', () => {
      expect(resolveFullscreenControlInsets({ top: 0, left: 0, right: 0 })).toEqual({
        top: 16,
        left: 20,
        right: 20,
      });
    });

    it('adds display cutout insets so controls never sit under a notch', () => {
      expect(
        resolveFullscreenControlInsets({ top: 30, left: 44, right: 0 })
      ).toEqual({
        top: 38,
        left: 56,
        right: 20,
      });
    });

    it('never produces negative offsets', () => {
      expect(
        resolveFullscreenControlInsets({ top: -5, left: -10, right: -20 })
      ).toEqual({
        top: 16,
        left: 20,
        right: 20,
      });
    });
  });

  it('never crops or stretches broadcast video', () => {
    expect(FULLSCREEN_VIDEO_FIT).toBe('contain');
  });
});
