import { Link, useLocalSearchParams } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthAtmosphere } from '@/components/auth-atmosphere';
import { GrabItLogo } from '@/components/grabit-logo';
import { PrimaryButton } from '@/components/primary-button';
import { AuthColors, SpacingTokens } from '@/constants/theme';
import { resendVerificationEmail } from '@/api/client';

export default function VerifyEmailScreen() {
  const { email: emailParam } = useLocalSearchParams<{ email?: string | string[] }>();
  const email = Array.isArray(emailParam) ? emailParam[0] : emailParam;
  const [isResending, setIsResending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleResend() {
    if (!email) {
      setError('Return to registration and enter your email address.');
      return;
    }

    setIsResending(true);
    setMessage(null);
    setError(null);

    try {
      await resendVerificationEmail(email);
      setMessage('If this account needs verification, a new email is on its way.');
    } catch (resendError) {
      setError(
        resendError instanceof Error
          ? resendError.message
          : 'Unable to resend the verification email. Please try again.',
      );
    } finally {
      setIsResending(false);
    }
  }

  return (
    <View style={styles.screenRoot}>
      <AuthAtmosphere />
      <StatusBar style="light" />
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardAvoidingView}>
          <ScrollView contentContainerStyle={styles.scrollContent}>
            <View style={styles.content}>
              <View style={styles.heading}>
                <GrabItLogo />
                <Text style={styles.title}>Verify your email</Text>
                <Text style={styles.description}>
                  We sent a verification link to {email || 'your email address'}. Open it to
                  activate your GrabIt account. Your client dashboard will open automatically.
                </Text>
              </View>

              {message && (
                <Text accessibilityRole="alert" style={styles.successMessage}>
                  {message}
                </Text>
              )}
              {error && (
                <Text accessibilityRole="alert" style={styles.errorMessage}>
                  {error}
                </Text>
              )}

              <PrimaryButton
                title="Resend verification email"
                loading={isResending}
                onPress={() => void handleResend()}
              />

              <View style={styles.accountPrompt}>
                <Text style={styles.accountPromptText}>Already verified?</Text>
                <Link href="/login" style={styles.accountPromptLink}>
                  Sign In
                </Link>
              </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screenRoot: {
    flex: 1,
    backgroundColor: AuthColors.background,
  },
  safeArea: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: SpacingTokens.lg,
  },
  content: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    gap: SpacingTokens.xl,
    paddingHorizontal: SpacingTokens.lg,
  },
  heading: {
    alignItems: 'center',
    gap: SpacingTokens.sm,
  },
  title: {
    color: AuthColors.text,
    fontSize: 21,
    fontWeight: '700',
    textAlign: 'center',
  },
  description: {
    maxWidth: 300,
    color: AuthColors.textSecondary,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },
  successMessage: {
    color: AuthColors.primary,
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },
  errorMessage: {
    color: '#FFAAAA',
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },
  accountPrompt: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: SpacingTokens.xs,
  },
  accountPromptText: {
    color: AuthColors.textSecondary,
    fontSize: 12,
  },
  accountPromptLink: {
    color: AuthColors.text,
    fontSize: 12,
    fontWeight: '700',
    textDecorationLine: 'none',
  },
});
