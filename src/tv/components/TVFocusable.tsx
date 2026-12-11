import React, { useState } from 'react';
import { Pressable, StyleSheet, StyleProp, ViewStyle, PressableProps } from 'react-native';
import { TVFocus } from '../theme/tvTheme';

interface TVFocusableProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  focusedStyle?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

/**
 * D-pad focus primitive: every pressable surface on TV routes through this so the violet
 * focus ring (the one visual stand-in for touch/hover everywhere on this platform) is applied
 * consistently rather than re-implemented per screen.
 */
export const TVFocusable: React.FC<TVFocusableProps> = ({ style, focusedStyle, children, ...pressableProps }) => {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <Pressable
      focusable
      onFocus={e => {
        setIsFocused(true);
        pressableProps.onFocus?.(e);
      }}
      onBlur={e => {
        setIsFocused(false);
        pressableProps.onBlur?.(e);
      }}
      style={[style, isFocused && styles.focused, isFocused && focusedStyle]}
      {...pressableProps}
    >
      {children}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  focused: {
    borderWidth: TVFocus.borderWidth,
    borderColor: TVFocus.borderColor,
    shadowColor: TVFocus.borderColor,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 12,
    elevation: 8,
    transform: [{ scale: TVFocus.scale }],
  },
});

export default TVFocusable;
