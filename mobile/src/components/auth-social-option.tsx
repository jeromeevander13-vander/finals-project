import { StyleSheet, Text, View } from 'react-native';

import { AuthColors, BorderRadius, SpacingTokens } from '@/constants/theme';

export function AuthSocialOption() {
  return (
    <View style={styles.container}>
      <View style={styles.divider}>
        <View style={styles.dividerLine} />
        <Text style={styles.dividerLabel}>Or continue with</Text>
        <View style={styles.dividerLine} />
      </View>

      <View accessibilityLabel="Continue with Google" style={styles.googleOption}>
        <Text style={styles.googleMark}>G</Text>
        <Text style={styles.googleLabel}>Google</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: SpacingTokens.md,
  },
  divider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.md,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: AuthColors.border,
  },
  dividerLabel: {
    color: AuthColors.textSecondary,
    fontSize: 12,
    fontWeight: '500',
  },
  googleOption: {
    minWidth: 136,
    minHeight: 38,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SpacingTokens.md,
    paddingHorizontal: SpacingTokens.lg,
    borderWidth: 1,
    borderColor: AuthColors.border,
    borderRadius: BorderRadius.pill,
    backgroundColor: AuthColors.background,
  },
  googleMark: {
    color: '#65A4FF',
    fontSize: 17,
    fontWeight: '800',
  },
  googleLabel: {
    color: AuthColors.text,
    fontSize: 14,
    fontWeight: '600',
  },
});
