import { Redirect } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ErrorBanner } from '@/components/error-banner';
import { PrimaryButton } from '@/components/primary-button';
import { SectionCard } from '@/components/section-card';
import { Colors, SpacingTokens } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unable to sign out. Please try again.';
}

export default function DeliveriesScreen() {
  const { isAuthenticated, signOut } = useAuth();
  const [signOutError, setSignOutError] = useState<string | null>(null);

  async function handleSignOut() {
    setSignOutError(null);

    try {
      await signOut();
    } catch (error) {
      setSignOutError(errorMessage(error));
    }
  }

  if (!isAuthenticated) {
    return (
      <View style={styles.screenRoot}>
        <Redirect href="/login" />
      </View>
    );
  }

  return (
    <View style={styles.screenRoot}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.heading}>
            <Text style={styles.title}>Deliveries</Text>
            <Text style={styles.subtitle}>Your rider workspace</Text>
          </View>

          {signOutError && (
            <ErrorBanner
              message={signOutError}
              onRetry={() => void handleSignOut()}
              retryLabel="Try again"
            />
          )}

          <SectionCard
            title="Assigned deliveries"
            description="Delivery assignments will appear here."
            headerRight={
              <PrimaryButton
                title="Sign out"
                variant="outline"
                onPress={() => void handleSignOut()}
                style={styles.signOutButton}
              />
            }>
            <Text style={styles.emptyState}>No deliveries are available right now.</Text>
          </SectionCard>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screenRoot: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  content: {
    width: '100%',
    maxWidth: 760,
    alignSelf: 'center',
    gap: SpacingTokens.lg,
    padding: SpacingTokens.lg,
  },
  heading: {
    gap: SpacingTokens.xs,
  },
  title: {
    color: Colors.light.text,
    fontSize: 28,
    fontWeight: '700',
  },
  subtitle: {
    color: Colors.light.textSecondary,
    fontSize: 15,
  },
  emptyState: {
    color: Colors.light.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
  signOutButton: {
    alignSelf: 'flex-start',
    minHeight: 40,
    paddingHorizontal: SpacingTokens.sm,
  },
});
