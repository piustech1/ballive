import React, { useRef } from 'react';
import {
  Animated,
  Text,
  TouchableWithoutFeedback,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';

interface PrimaryAuthButtonProps {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
}

/** Premium solid accent CTA with a subtle press animation, loading & disabled states. */
export const PrimaryAuthButton: React.FC<PrimaryAuthButtonProps> = ({
  label,
  onPress,
  loading = false,
  disabled = false,
}) => {
  const scale = useRef(new Animated.Value(1)).current;
  const isInert = disabled || loading;

  const animateTo = (toValue: number) => {
    Animated.spring(scale, {
      toValue,
      useNativeDriver: true,
      speed: 40,
      bounciness: 6,
    }).start();
  };

  return (
    <TouchableWithoutFeedback
      onPress={isInert ? undefined : onPress}
      onPressIn={() => !isInert && animateTo(0.97)}
      onPressOut={() => !isInert && animateTo(1)}
      accessibilityRole="button"
      accessibilityState={{ disabled: isInert }}
      accessibilityLabel={label}
    >
      <Animated.View
        style={[
          styles.button,
          { transform: [{ scale }] },
          isInert ? styles.buttonDisabled : null,
        ]}
      >
        {loading ? (
          <ActivityIndicator color="#0E0D14" size="small" />
        ) : (
          <Text style={styles.label}>{label}</Text>
        )}
      </Animated.View>
    </TouchableWithoutFeedback>
  );
};

const styles = StyleSheet.create({
  button: {
    backgroundColor: '#7952FC',
    borderRadius: 16,
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#7952FC',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.32,
    shadowRadius: 14,
    elevation: 6,
  },
  buttonDisabled: {
    opacity: 0.5,
    shadowOpacity: 0,
    elevation: 0,
  },
  label: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#0E0D14',
    letterSpacing: -0.1,
  },
});

export default PrimaryAuthButton;
