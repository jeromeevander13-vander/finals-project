import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';

import { BorderRadius, Colors, SpacingTokens } from '@/constants/theme';

export type PrimaryButtonProps = {
  title: string;
  onPress: () => void;
  variant?: 'solid' | 'outline';
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  labelStyle?: StyleProp<TextStyle>;
};

export function PrimaryButton({
  title,
  onPress,
  variant = 'solid',
  loading = false,
  disabled = false,
  style,
  labelStyle,
}: PrimaryButtonProps) {
  const isDisabled = disabled || loading;
  const isOutline = variant === 'outline';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ busy: loading, disabled: isDisabled }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        isOutline ? styles.outline : styles.solid,
        pressed && !isDisabled && styles.pressed,
        isDisabled && styles.disabled,
        style,
      ]}>
      {loading && (
        <ActivityIndicator
          color={isOutline ? Colors.light.primary : Colors.light.backgroundElement}
          size="small"
        />
      )}
      <Text
        style={[
          styles.label,
          isOutline ? styles.outlineLabel : styles.solidLabel,
          labelStyle,
        ]}>
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignSelf: 'stretch',
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SpacingTokens.sm,
    paddingHorizontal: SpacingTokens.lg,
    borderWidth: 1,
    borderRadius: BorderRadius.control,
  },
  solid: {
    backgroundColor: Colors.light.primary,
    borderColor: Colors.light.primary,
  },
  outline: {
    backgroundColor: Colors.light.backgroundElement,
    borderColor: Colors.light.primary,
  },
  pressed: {
    opacity: 0.78,
  },
  disabled: {
    opacity: 0.55,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
  },
  solidLabel: {
    color: Colors.light.backgroundElement,
  },
  outlineLabel: {
    color: Colors.light.primary,
  },
});
