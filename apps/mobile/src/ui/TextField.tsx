import { Eye, EyeSlash } from 'phosphor-react-native';
import React, { useState } from 'react';
import {
  Platform,
  Pressable,
  TextInput as RNTextInput,
  StyleSheet,
  View,
  type StyleProp,
  type TextInputProps as RNTextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { useTheme } from '@/theme';
import { Text } from './Text';

export interface TextFieldProps extends Omit<RNTextInputProps, 'style'> {
  label: string;
  error?: string;
  helperText?: string;
  helperColor?: 'inkMuted' | 'income' | 'danger';
  rightSlot?: React.ReactNode;
  isPassword?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
}

export function TextField({
  label,
  error,
  helperText,
  helperColor = 'inkMuted',
  rightSlot,
  isPassword = false,
  containerStyle,
  ...rest
}: TextFieldProps) {
  const { colors, radii, spacing, typography } = useTheme();
  const [focused, setFocused] = useState(false);
  const [obscured, setObscured] = useState(isPassword);

  const borderColor = error
    ? colors.danger
    : focused
      ? colors.primary
      : colors.border;

  const webDepth =
    Platform.OS === 'web'
      ? ({
          boxShadow: error
            ? '0 0 0 3px rgba(166, 51, 39, 0.14)'
            : focused
              ? '0 0 0 3px rgba(168, 75, 37, 0.16)'
              : 'inset 0 1px 2px rgba(36, 24, 17, 0.05)',
        } as unknown as ViewStyle)
      : undefined;

  return (
    <View style={[styles.wrapper, { gap: spacing.xs }, containerStyle]}>
      <Text variant="label" color="inkMuted">
        {label}
      </Text>

      <View
        style={[
          styles.inputBox,
          {
            backgroundColor: focused ? colors.surface : colors.surface2,
            borderColor,
            borderWidth: focused || error ? 1.5 : 1,
            borderRadius: 16,
            paddingHorizontal: spacing.lg,
          },
          webDepth,
        ]}
      >
        <RNTextInput
          placeholderTextColor={colors.inkMuted}
          maxFontSizeMultiplier={1.3}
          secureTextEntry={obscured}
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          style={[
            styles.input,
            typography.body,
            { color: colors.ink },
            Platform.OS === 'web' ? ({ outlineStyle: 'none' } as unknown as TextStyle) : undefined,
          ]}
          {...rest}
        />

        {rightSlot}

        {isPassword ? (
          <Pressable
            onPress={() => setObscured((prev) => !prev)}
            accessibilityRole="button"
            accessibilityLabel={obscured ? 'Mostrar contraseña' : 'Ocultar contraseña'}
            hitSlop={8}
            style={styles.eyeButton}
          >
            {obscured ? (
              <Eye size={20} weight="regular" color={colors.inkMuted} />
            ) : (
              <EyeSlash size={20} weight="regular" color={colors.inkMuted} />
            )}
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <Text variant="caption" color="danger">
          {error}
        </Text>
      ) : helperText ? (
        <Text variant="caption" color={helperColor}>
          {helperText}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  inputBox: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.2,
    gap: 8,
  },
  input: {
    flex: 1,
    paddingVertical: 12,
  },
  eyeButton: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: -10,
  },
});
