import { Link } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthAtmosphere } from '@/components/auth-atmosphere';
import { GrabItLogo } from '@/components/grabit-logo';
import { AuthColors, BorderRadius, SpacingTokens } from '@/constants/theme';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');

  return (
    <View style={styles.screenRoot}>
      <AuthAtmosphere />
      <StatusBar style="light" />
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardAvoidingView}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled">
            <View style={styles.content}>
              <View style={styles.heading}>
                <GrabItLogo />
                <Text style={styles.title}>Forgot Password?</Text>
                <Text style={styles.description}>
                  Enter your email and we&apos;ll send a 5-digit verification code instantly.
                </Text>
              </View>

              <View style={styles.form}>
                <View style={styles.field}>
                  <Text style={styles.label}>Email address*</Text>
                  <TextInput
                    accessibilityLabel="Email address"
                    autoCapitalize="none"
                    autoComplete="email"
                    keyboardType="email-address"
                    onChangeText={setEmail}
                    placeholder="example@gmail.com"
                    placeholderTextColor={AuthColors.textSecondary}
                    returnKeyType="done"
                    style={styles.input}
                    textContentType="emailAddress"
                    value={email}
                  />
                </View>

                <View
                  accessibilityLabel="Send Code. Password recovery is not available yet."
                  accessibilityRole="text"
                  style={styles.sendCodeButton}>
                  <Text style={styles.sendCodeLabel}>Send Code</Text>
                </View>
              </View>

              <View style={styles.accountPrompt}>
                <Text style={styles.accountPromptText}>Already have an account?</Text>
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
    gap: SpacingTokens.xxl,
    paddingHorizontal: SpacingTokens.lg,
  },
  heading: {
    alignItems: 'center',
    gap: SpacingTokens.md,
  },
  title: {
    color: AuthColors.text,
    fontSize: 21,
    fontWeight: '700',
    textAlign: 'center',
  },
  description: {
    maxWidth: 280,
    color: AuthColors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  form: {
    gap: SpacingTokens.lg,
  },
  field: {
    gap: SpacingTokens.xs,
  },
  label: {
    color: AuthColors.text,
    fontSize: 12,
    fontWeight: '500',
  },
  input: {
    minHeight: 46,
    paddingHorizontal: SpacingTokens.md,
    borderWidth: 1,
    borderColor: AuthColors.border,
    borderRadius: BorderRadius.control,
    backgroundColor: AuthColors.card,
    color: AuthColors.text,
    fontSize: 13,
  },
  sendCodeButton: {
    minHeight: 46,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: BorderRadius.pill,
    backgroundColor: AuthColors.primary,
  },
  sendCodeLabel: {
    color: AuthColors.background,
    fontSize: 14,
    fontWeight: '700',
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
