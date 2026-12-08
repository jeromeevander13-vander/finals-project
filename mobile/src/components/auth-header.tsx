import { Link } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { BorderRadius, Colors, SpacingTokens } from '@/constants/theme';

type AuthHeaderProps = {
  activeScreen: 'login' | 'register';
};

export function AuthHeader({ activeScreen }: AuthHeaderProps) {
  return (
    <View>
      <View style={styles.banner}>
        <View style={styles.bannerContent}>
          <View style={styles.brandRow}>
            <View style={styles.brandMark}>
              <Text style={styles.brandMarkText}>G</Text>
            </View>
            <View style={styles.brandCopy}>
              <Text style={styles.brandTitle}>GrabIt</Text>
              <Text style={styles.brandSubtitle}>Your marketplace, on the move.</Text>
            </View>
          </View>
          <View style={styles.partnerBadge}>
            <Text style={styles.partnerBadgeText}>Rider Partner</Text>
          </View>
        </View>
      </View>

      <View style={styles.tabs}>
        <Link href="/login" asChild>
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: activeScreen === 'login' }}
            style={StyleSheet.flatten([styles.tab, activeScreen === 'login' && styles.activeTab])}>
            <Text style={[styles.tabText, activeScreen === 'login' && styles.activeTabText]}>
              Log In
            </Text>
          </Pressable>
        </Link>
        <Link href="/register" asChild>
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: activeScreen === 'register' }}
            style={StyleSheet.flatten([
              styles.tab,
              activeScreen === 'register' && styles.activeTab,
            ])}>
            <Text style={[styles.tabText, activeScreen === 'register' && styles.activeTabText]}>
              Register
            </Text>
          </Pressable>
        </Link>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    width: '100%',
    backgroundColor: Colors.light.primary,
    paddingHorizontal: SpacingTokens.lg,
    paddingVertical: SpacingTokens.xl,
  },
  bannerContent: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    alignItems: 'flex-start',
    gap: SpacingTokens.sm,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.md,
  },
  brandMark: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BorderRadius.card,
    backgroundColor: Colors.light.backgroundElement,
  },
  brandMarkText: {
    color: Colors.light.primary,
    fontSize: 28,
    fontWeight: '900',
  },
  brandCopy: {
    gap: SpacingTokens.xs,
  },
  brandTitle: {
    color: Colors.light.backgroundElement,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: -0.5,
  },
  brandSubtitle: {
    color: '#FFE7E0',
    fontSize: 12,
    fontWeight: '500',
  },
  partnerBadge: {
    paddingHorizontal: SpacingTokens.md,
    paddingVertical: SpacingTokens.sm,
    borderRadius: BorderRadius.pill,
    backgroundColor: '#D83E22',
  },
  partnerBadgeText: {
    color: Colors.light.backgroundElement,
    fontSize: 11,
    fontWeight: '700',
  },
  tabs: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    flexDirection: 'row',
    marginTop: SpacingTokens.lg,
    padding: SpacingTokens.xs,
    borderRadius: BorderRadius.control,
    backgroundColor: '#FCE9E4',
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 42,
    borderRadius: BorderRadius.control - 2,
  },
  activeTab: {
    backgroundColor: Colors.light.backgroundElement,
    shadowColor: Colors.light.text,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 1,
  },
  tabText: {
    color: Colors.light.textSecondary,
    fontSize: 14,
    fontWeight: '600',
  },
  activeTabText: {
    color: Colors.light.primary,
    fontWeight: '700',
  },
});
