import { Link, Redirect } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';

import { ApiError } from '@/api/client';
import { AuthAtmosphere } from '@/components/auth-atmosphere';
import { GrabItLogo } from '@/components/grabit-logo';
import { PrimaryButton } from '@/components/primary-button';
import {
  AuthColors,
  BorderRadius,
  SpacingTokens,
} from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unable to sign in. Please try again.';
}

export default function LoginScreen() {
  const { isAuthenticated, user, signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [verificationEmail, setVerificationEmail] = useState<string | null>(null);

  async function handleSubmit() {
    setIsSubmitting(true);
    setServerError(null);
    setVerificationEmail(null);

    try {
      await signIn(email.trim(), password, rememberMe);
    } catch (error) {
      setServerError(getErrorMessage(error));
      if (error instanceof ApiError && error.code === 'email_not_verified') {
        setVerificationEmail(email.trim());
      }
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isAuthenticated) {
    return (
      <View style={styles.screenRoot}>
        <Redirect
          href={
            user?.role === 'admin'
              ? '/admin'
              : user?.role === 'rider'
                ? '/deliveries'
                : '/'
          }
        />
      </View>
    );
  }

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
              <View style={styles.card}>
                <View style={styles.cardHeading}>
                  <GrabItLogo />
                  <Text style={styles.cardTitle}>Get Started</Text>
                  <Text style={styles.cardDescription}>
                    Sign in to access smart, personalized delivery services.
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
                      onChangeText={(value) => {
                        setEmail(value);
                        setVerificationEmail(null);
                      }}
                      placeholder="example@gmail.com"
                      placeholderTextColor={AuthColors.textSecondary}
                      returnKeyType="next"
                      style={styles.input}
                      textContentType="emailAddress"
                      value={email}
                    />
                  </View>

                  <View style={styles.field}>
                    <Text style={styles.label}>Password*</Text>
                    <View style={styles.passwordInputWrapper}>
                      <TextInput
                        accessibilityLabel="Password"
                        autoComplete="password"
                        onChangeText={setPassword}
                        onSubmitEditing={() => void handleSubmit()}
                        placeholder="@Sn123sh#"
                        placeholderTextColor={AuthColors.textSecondary}
                        returnKeyType="go"
                        secureTextEntry={!showPassword}
                        style={styles.passwordInput}
                        textContentType="password"
                        value={password}
                      />
                      <Pressable
                        accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                        accessibilityRole="button"
                        onPress={() => setShowPassword((visible) => !visible)}
                        style={({ pressed }) => [
                          styles.visibilityButton,
                          pressed && styles.pressed,
                        ]}>
                        <Text style={styles.visibilityLabel}>
                          {showPassword ? 'Hide' : 'Show'}
                        </Text>
                      </Pressable>
                    </View>
                  </View>

                  <View style={styles.optionsRow}>
                    <Pressable
                      accessibilityLabel="Remember me"
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: rememberMe }}
                      onPress={() => setRememberMe((checked) => !checked)}
                      style={styles.rememberOption}>
                      <View style={[styles.checkbox, rememberMe && styles.checkboxChecked]}>
                        {rememberMe && <Text style={styles.checkboxMark}>✓</Text>}
                      </View>
                      <Text style={styles.rememberLabel}>Remember me</Text>
                    </Pressable>
                    <Link href="/forgot-password" style={styles.forgotLink}>
                      Forgot Password?
                    </Link>
                  </View>

                  {serverError && (
                    <View accessibilityRole="alert" style={styles.errorAlert}>
                      <Text style={styles.errorText}>{serverError}</Text>
                    </View>
                  )}
                  {verificationEmail && (
                    <Link
                      href={{ pathname: '/verify-email', params: { email: verificationEmail } }}
                      style={styles.verificationLink}>
                      Resend verification email
                    </Link>
                  )}

                  <PrimaryButton
                    title="Sign in"
                    loading={isSubmitting}
                    disabled={!email.trim() || !password}
                    onPress={() => void handleSubmit()}
                    style={styles.submitButton}
                    labelStyle={styles.submitLabel}
                  />
                </View>

                <View style={styles.accountPrompt}>
                  <Text style={styles.accountPromptText}>Don&apos;t have an account?</Text>
                  <Link href="/register" style={styles.accountPromptLink}>
                    Sign Up
                  </Link>
                </View>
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
    paddingHorizontal: SpacingTokens.lg,
  },
  card: {
    gap: SpacingTokens.xl,
  },
  cardHeading: {
    gap: SpacingTokens.sm,
    alignItems: 'center',
    marginBottom: SpacingTokens.sm,
  },
  cardTitle: {
    color: AuthColors.text,
    fontSize: 21,
    fontWeight: '700',
    textAlign: 'center',
  },
  cardDescription: {
    maxWidth: 260,
    color: AuthColors.textSecondary,
    fontSize: 12,
    lineHeight: 18,
    textAlign: 'center',
  },
  form: {
    gap: SpacingTokens.md,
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
  passwordInputWrapper: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: AuthColors.border,
    borderRadius: BorderRadius.control,
    backgroundColor: AuthColors.card,
  },
  passwordInput: {
    flex: 1,
    minWidth: 0,
    minHeight: 44,
    paddingLeft: SpacingTokens.md,
    color: AuthColors.text,
    fontSize: 13,
  },
  visibilityButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: SpacingTokens.md,
  },
  visibilityLabel: {
    color: AuthColors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  pressed: {
    opacity: 0.7,
  },
  errorAlert: {
    padding: SpacingTokens.md,
    borderRadius: BorderRadius.control,
    backgroundColor: '#2A1414',
  },
  errorText: {
    color: '#FFAAAA',
    fontSize: 14,
    lineHeight: 20,
  },
  verificationLink: {
    alignSelf: 'flex-start',
    color: AuthColors.primary,
    fontSize: 12,
    fontWeight: '700',
    textDecorationLine: 'none',
  },
  submitButton: {
    minHeight: 46,
    borderRadius: BorderRadius.pill,
    backgroundColor: AuthColors.primary,
    borderColor: AuthColors.primary,
  },
  submitLabel: {
    color: AuthColors.background,
    fontWeight: '700',
  },
  optionsRow: {
    minHeight: 22,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  rememberOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SpacingTokens.xs,
  },
  checkbox: {
    width: 18,
    height: 18,
    borderWidth: 1,
    borderColor: AuthColors.textSecondary,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    borderColor: AuthColors.primary,
    backgroundColor: AuthColors.primary,
  },
  checkboxMark: {
    color: AuthColors.background,
    fontSize: 13,
    lineHeight: 16,
    fontWeight: '700',
  },
  rememberLabel: {
    color: AuthColors.textSecondary,
    fontSize: 11,
  },
  forgotLink: {
    color: AuthColors.text,
    fontSize: 11,
    textDecorationLine: 'none',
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
