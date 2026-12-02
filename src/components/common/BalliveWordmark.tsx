import React from 'react';
import { Image, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

const BALLIVE_TEXT_LOGO = require('../../../assets/launch/ballive_text_logo.png');

// Intrinsic dimensions and measured visible glyph bounds of assets/launch/ballive_text_logo.png
// (2752x1536 RGBA with transparent outer margin; +12px safety pad prevents subpixel edge clipping).
const SOURCE_WIDTH = 2752;
const SOURCE_HEIGHT = 1536;
const VISIBLE_ORIGIN_X = 347;
const VISIBLE_ORIGIN_Y = 492;
const VISIBLE_WIDTH = 2111;
const VISIBLE_HEIGHT = 502;

interface BalliveWordmarkProps {
  /** Desired rendered width of the visible wordmark in dp. Height scales proportionally. */
  width?: number;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

/**
 * Renders the genuine transparent `ballive_text_logo.png` asset tightly framed
 * to its visible wordmark bounds so layout alignment and scale match accurately.
 */
export const BalliveWordmark: React.FC<BalliveWordmarkProps> = ({
  width = 180,
  style,
  accessibilityLabel = 'BALLIVE',
}) => {
  const scale = width / VISIBLE_WIDTH;
  const frameHeight = Math.round(VISIBLE_HEIGHT * scale * 10) / 10;

  return (
    <View
      accessible={true}
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      style={[
        styles.frame,
        {
          width,
          height: frameHeight,
        },
        style,
      ]}
    >
      <Image
        source={BALLIVE_TEXT_LOGO}
        resizeMode="contain"
        fadeDuration={0}
        style={{
          width: SOURCE_WIDTH * scale,
          height: SOURCE_HEIGHT * scale,
          marginLeft: -(VISIBLE_ORIGIN_X * scale),
          marginTop: -(VISIBLE_ORIGIN_Y * scale),
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  frame: {
    overflow: 'hidden',
    backgroundColor: 'transparent',
  },
});

export default BalliveWordmark;
