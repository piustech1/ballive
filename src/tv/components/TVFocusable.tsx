import React from 'react';
import { Pressable, StyleSheet, StyleProp, ViewStyle, PressableProps } from 'react-native';
import { TVFocus } from '../theme/tvTheme';

interface TVFocusableProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  focusedStyle?: StyleProp<ViewStyle>;
  children: React.ReactNode;
  /** Driven entirely by the JS D-pad virtual focus system (tvKeyBus + each screen's own
   * section/item state) — never by native Android focus. Core RN's native Android focus
   * search was found to run as a second, totally independent system alongside this one:
   * it moves to unpredictable views that don't match this highlight, and — because
   * DPAD_CENTER on a natively-focused Pressable also triggers that view's own onPress via
   * Android's normal key-to-click translation — it could silently fire a SECOND, different
   * action at the same time as this component's own explicit SELECT handling. `focusable`
   * is forced off below so native focus search has nothing to land on; only this prop (and
   * real touch/pointer-mode clicks, which don't need focus at all) can select anything.
   */
  focused?: boolean;
}

export const TVFocusable = React.forwardRef<any, TVFocusableProps>(
  ({ style, focusedStyle, children, focused, ...pressableProps }, ref) => {
    const isFocused = Boolean(focused);

    return (
      <Pressable
        ref={ref}
        focusable={false}
        style={[style, isFocused && styles.focused, isFocused && focusedStyle]}
        {...pressableProps}
      >
        {children}
      </Pressable>
    );
  }
);

const styles = StyleSheet.create({
  focused: {
    borderWidth: TVFocus.borderWidth,
    borderColor: TVFocus.borderColor,
  },
});

export default TVFocusable;
