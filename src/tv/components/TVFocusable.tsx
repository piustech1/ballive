import React, { useState } from 'react';
import { Pressable, StyleSheet, StyleProp, ViewStyle, PressableProps, findNodeHandle } from 'react-native';
import { TVFocus } from '../theme/tvTheme';

interface TVFocusableProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  focusedStyle?: StyleProp<ViewStyle>;
  children: React.ReactNode;
  /** Claims real Android focus on mount — exactly one element per screen should set this, or
   * D-pad has nothing to move away from (the root cause of "nothing ever highlights"). */
  hasTVPreferredFocus?: boolean;
  /** Pins what RIGHT does at this element, bypassing Android's geometric nearest-neighbor
   * search — pass a ref's node handle (e.g. this same element's own ref, to trap focus at a
   * list boundary) rather than letting focus jump somewhere unrelated on screen. */
  nextFocusRight?: number | null;
  nextFocusLeft?: number | null;
  nextFocusUp?: number | null;
  nextFocusDown?: number | null;
}

export const TVFocusable = React.forwardRef<any, TVFocusableProps>(
  ({ style, focusedStyle, children, hasTVPreferredFocus, nextFocusRight, nextFocusLeft, nextFocusUp, nextFocusDown, ...pressableProps }, ref) => {
    const [isFocused, setIsFocused] = useState(false);

    // nextFocus* are real Android-only props from core RN's ReactViewManager (not react-native-tvos),
    // just missing from Pressable's public TS surface — passed through via an any-cast spread.
    const nativeFocusProps: any = {
      nextFocusRight: nextFocusRight ?? undefined,
      nextFocusLeft: nextFocusLeft ?? undefined,
      nextFocusUp: nextFocusUp ?? undefined,
      nextFocusDown: nextFocusDown ?? undefined,
    };

    return (
      <Pressable
        ref={ref}
        focusable
        hasTVPreferredFocus={hasTVPreferredFocus}
        {...nativeFocusProps}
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
  }
);

export { findNodeHandle };

const styles = StyleSheet.create({
  focused: {
    borderWidth: TVFocus.borderWidth,
    borderColor: TVFocus.borderColor,
  },
});

export default TVFocusable;
