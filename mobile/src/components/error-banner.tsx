import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { PrimaryButton } from '@/components/primary-button';
import { BorderRadius, Colors, SpacingTokens, StatusBadgeColors } from '@/constants/theme';

export type ErrorBannerProps = {
  message: string;
  onRetry: () => void;
  title?: string;
  retryLabel?: string;
  style?: StyleProp<ViewStyle>;
};

export function ErrorBanner({
  message,
  onRetry,
  title = 'Something went wrong',
  retryLabel = 'Retry',
  style,
}: ErrorBannerProps) {
  const errorColors = StatusBadgeColors.Failed;

  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.banner,
        { backgroundColor: errorColors.backgroundColor, borderColor: Colors.light.border },
        style,
      ]}>
      <Text style={[styles.title, { color: errorColors.color }]}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      <PrimaryButton
        title={retryLabel}
        onPress={onRetry}
        variant="outline"
        style={styles.retryButton}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    alignItems: 'flex-start',
    gap: SpacingTokens.sm,
    padding: SpacingTokens.md,
    borderWidth: 1,
    borderRadius: BorderRadius.card,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
  },
  message: {
    color: StatusBadgeColors.Failed.color,
    fontSize: 14,
    lineHeight: 20,
  },
  retryButton: {
    alignSelf: 'flex-start',
    minHeight: 40,
    marginTop: SpacingTokens.xs,
  },
});
