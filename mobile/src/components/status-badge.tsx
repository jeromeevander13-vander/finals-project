import { StyleSheet, Text, View } from 'react-native';

import {
  BorderRadius,
  DeliveryStatus,
  SpacingTokens,
  StatusBadgeColors,
} from '@/constants/theme';

export type StatusBadgeProps = {
  status: DeliveryStatus;
};

export function StatusBadge({ status }: StatusBadgeProps) {
  const colors = StatusBadgeColors[status];

  return (
    <View
      accessible
      accessibilityLabel={status}
      style={[styles.badge, { backgroundColor: colors.backgroundColor }]}>
      <View style={[styles.dot, { backgroundColor: colors.color }]} />
      <Text style={[styles.label, { color: colors.color }]}>{status}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.xs,
    paddingHorizontal: SpacingTokens.sm,
    paddingVertical: SpacingTokens.xs,
    borderRadius: BorderRadius.pill,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: BorderRadius.pill,
  },
  label: {
    fontSize: 12,
    fontWeight: '600',
    lineHeight: 16,
  },
});
