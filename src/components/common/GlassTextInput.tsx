import React, { useState } from 'react';
import {
  View,
  TextInput,
  Text,
  TouchableOpacity,
  StyleSheet,
  TextInputProps,
} from 'react-native';
import { Eye, EyeOff } from 'lucide-react-native';
import Colors from '../../theme/colors';

interface GlassTextInputProps extends Omit<TextInputProps, 'style'> {
  isPassword?: boolean;
  error?: string;
}

/**
 * Sophisticated glass-inspired text input used across Login / Sign Up.
 * Dark translucent surface, subtle border, no gradient outlines.
 */
export const GlassTextInput: React.FC<GlassTextInputProps> = ({
  isPassword = false,
  error,
  ...inputProps
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const [isSecure, setIsSecure] = useState(isPassword);

  return (
    <View style={styles.wrapper}>
      <View
        style={[
          styles.fieldContainer,
          isFocused && styles.fieldContainerFocused,
          error ? styles.fieldContainerError : null,
        ]}
      >
        <TextInput
          {...inputProps}
          style={styles.input}
          placeholderTextColor="rgba(236, 233, 250, 0.38)"
          secureTextEntry={isSecure}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          selectionColor="#7952FC"
        />
        {isPassword && (
          <TouchableOpacity
            onPress={() => setIsSecure(prev => !prev)}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityRole="button"
            accessibilityLabel={isSecure ? 'Show password' : 'Hide password'}
          >
            {isSecure ? (
              <EyeOff size={18} color="rgba(236, 233, 250, 0.56)" strokeWidth={2} />
            ) : (
              <Eye size={18} color="rgba(236, 233, 250, 0.56)" strokeWidth={2} />
            )}
          </TouchableOpacity>
        )}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  fieldContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(18, 16, 28, 0.58)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.14)',
    borderRadius: 14,
    paddingHorizontal: 16,
    height: 52,
  },
  fieldContainerFocused: {
    borderColor: 'rgba(121, 82, 252, 0.6)',
    backgroundColor: 'rgba(24, 20, 36, 0.72)',
  },
  fieldContainerError: {
    borderColor: 'rgba(255, 92, 92, 0.6)',
  },
  input: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '500',
    color: Colors.textPrimary,
    paddingVertical: 0,
  },
  errorText: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#FF8A8A',
    marginTop: 6,
    marginLeft: 2,
  },
});

export default GlassTextInput;
