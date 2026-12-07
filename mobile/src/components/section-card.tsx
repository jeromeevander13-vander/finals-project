import type { PropsWithChildren, ReactNode } from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { BorderRadius, Colors, SpacingTokens } from '@/constants/theme';

export type SectionCardProps = PropsWithChildren<{
  title?: string;
  description?: string;
  headerRight?: ReactNode;
  style?: StyleProp<ViewStyle>;
}>;

export function SectionCard({
  children,
  title,
  description,
  headerRight,
  style,
}: SectionCardProps) {
  const hasHeader = Boolean(title || description || headerRight);

  return (
    <View style={[styles.card, style]}>
      {hasHeader && (
        <View style={styles.header}>
          <View style={styles.headerText}>
            {title && <Text style={styles.title}>{title}</Text>}
            {description && <Text style={styles.description}>{description}</Text>}
          </View>
          {headerRight}
        </View>
      )}
      <View>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: SpacingTokens.lg,
    backgroundColor: Colors.light.backgroundElement,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: BorderRadius.card,
    shadowColor: Colors.light.text,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SpacingTokens.md,
    marginBottom: SpacingTokens.md,
  },
  headerText: {
    flex: 1,
    minWidth: 0,
    gap: SpacingTokens.xs,
  },
  title: {
    color: Colors.light.text,
    fontSize: 18,
    fontWeight: '700',
  },
  description: {
    color: Colors.light.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
});
