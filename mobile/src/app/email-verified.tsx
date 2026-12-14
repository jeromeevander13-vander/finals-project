import { Link, router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GrabItLogo } from '@/components/grabit-logo';
import { AuthColors, SpacingTokens } from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';

export default function EmailVerifiedScreen() {
  const { ticket: ticketParam } = useLocalSearchParams<{ ticket?: string | string[] }>();
  const ticket = Array.isArray(ticketParam) ? ticketParam[0] : ticketParam;
  const { completeEmailVerification } = useAuth();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isActive = true;

    if (!ticket) {
      return () => {
        isActive = false;
      };
    }

    completeEmailVerification(ticket)
      .then((verifiedUser) => {
        if (isActive) {
          router.replace(
            verifiedUser.role === 'admin'
              ? '/admin'
              : verifiedUser.role === 'rider'
                ? '/deliveries'
                : '/',
          );
        }
      })
      .catch((verificationError: unknown) => {
        if (isActive) {
          setError(
            verificationError instanceof Error
              ? verificationError.message
              : 'Unable to open your dashboard. Please sign in manually.',
          );
        }
      });

    return () => {
      isActive = false;
    };
  }, [completeEmailVerification, ticket]);

  const displayedError =
    error ||
    (!ticket
      ? 'This verification link is missing its sign-in code. Please sign in manually.'
      : null);

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.content}>
        <GrabItLogo size={172} />
        {displayedError ? (
          <>
            <Text style={styles.title}>Email verified</Text>
            <Text accessibilityRole="alert" style={styles.message}>
              {displayedError}
            </Text>
            <Link href="/login" style={styles.link}>
              Go to sign in
            </Link>
          </>
        ) : (
          <>
            <ActivityIndicator size="large" color={AuthColors.primary} />
            <Text style={styles.title}>Opening your dashboard</Text>
            <Text style={styles.message}>Your email is verified. Just a moment...</Text>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    justifyContent: 'center',
    backgroundColor: AuthColors.background,
  },
  content: {
    alignItems: 'center',
    gap: SpacingTokens.md,
    padding: SpacingTokens.xl,
  },
  title: {
    color: AuthColors.text,
    fontSize: 21,
    fontWeight: '700',
    textAlign: 'center',
  },
  message: {
    color: AuthColors.textSecondary,
    fontSize: 14,
    lineHeight: 21,
    textAlign: 'center',
  },
  link: {
    marginTop: SpacingTokens.sm,
    color: AuthColors.primary,
    fontSize: 14,
    fontWeight: '700',
  },
});
