import { Link, Redirect, router } from 'expo-router';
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
  return error instanceof Error ? error.message : 'Unable to create your account. Please try again.';
}

function getValidationMessage(
  name: string,
  email: string,
  password: string,
  passwordConfirmation: string,
): string | null {
  if (!name.trim()) {
    return 'Enter your full name.';
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    return 'Enter a valid email address.';
  }

  if (password.length < 8) {
    return 'Your password must be at least 8 characters.';
  }

  if (password !== passwordConfirmation) {
    return 'Your passwords do not match.';
  }

  return null;
}

export default function RegisterScreen() {
  const { isAuthenticated, user, signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirmation, setPasswordConfirmation] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit() {
    const validationMessage = getValidationMessage(name, email, password, passwordConfirmation);
    if (validationMessage) {
      setFormError(validationMessage);
      return;
    }

    setIsSubmitting(true);
    setFormError(null);

    try {
      await signUp(name.trim(), email.trim(), password, passwordConfirmation);
      router.replace({ pathname: '/verify-email', params: { email: email.trim() } });
    } catch (error) {
      setFormError(getErrorMessage(error));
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
                  <Text style={styles.cardTitle}>Create Your Account?</Text>
                  <Text style={styles.cardDescription}>
                    Create your account to get started with GrabIt.
                  </Text>
                </View>

                <View style={styles.form}>
                  <View style={styles.field}>
                    <Text style={styles.label}>Full Name*</Text>
                    <TextInput
                      accessibilityLabel="Full name"
                      autoCapitalize="words"
                      autoComplete="name"
                      onChangeText={(value) => {
                        setName(value);
                        setFormError(null);
                      }}
                      placeholder="Alex Smith"
                      placeholderTextColor={AuthColors.textSecondary}
                      returnKeyType="next"
                      style={styles.input}
                      textContentType="name"
                      value={name}
                    />
                  </View>

                  <View style={styles.field}>
                    <Text style={styles.label}>Email address*</Text>
                    <TextInput
                      accessibilityLabel="Email address"
                      autoCapitalize="none"
                      autoComplete="email"
                      keyboardType="email-address"
                      onChangeText={(value) => {
                        setEmail(value);
                        setFormError(null);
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
                        autoCapitalize="none"
                        autoComplete="new-password"
                        onChangeText={(value) => {
                          setPassword(value);
                          setFormError(null);
                        }}
                        placeholder="@Sn123sh#"
                        placeholderTextColor={AuthColors.textSecondary}
                        returnKeyType="next"
                        secureTextEntry={!showPassword}
                        style={styles.passwordInput}
                        textContentType="newPassword"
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

                  <View style={styles.field}>
                    <Text style={styles.label}>Confirm password*</Text>
                    <View style={styles.passwordInputWrapper}>
                      <TextInput
                        accessibilityLabel="Confirm password"
                        autoCapitalize="none"
                        autoComplete="new-password"
                        onChangeText={(value) => {
                          setPasswordConfirmation(value);
                          setFormError(null);
                        }}
                        onSubmitEditing={() => void handleSubmit()}
                        placeholder="@Sn123sh#"
                        placeholderTextColor={AuthColors.textSecondary}
                        returnKeyType="done"
                        secureTextEntry={!showConfirmation}
                        style={styles.passwordInput}
                        textContentType="newPassword"
                        value={passwordConfirmation}
                      />
                      <Pressable
                        accessibilityLabel={
                          showConfirmation ? 'Hide confirmation' : 'Show confirmation'
                        }
                        accessibilityRole="button"
                        onPress={() => setShowConfirmation((visible) => !visible)}
                        style={({ pressed }) => [
                          styles.visibilityButton,
                          pressed && styles.pressed,
                        ]}>
                        <Text style={styles.visibilityLabel}>
                          {showConfirmation ? 'Hide' : 'Show'}
                        </Text>
                      </Pressable>
                    </View>
                  </View>

                  {formError && (
                    <View accessibilityRole="alert" style={styles.errorAlert}>
                      <Text style={styles.errorText}>{formError}</Text>
                    </View>
                  )}

                  <PrimaryButton
                    title="Register"
                    loading={isSubmitting}
                    onPress={() => void handleSubmit()}
                    style={styles.submitButton}
                    labelStyle={styles.submitLabel}
                  />
                </View>

                <View style={styles.accountPrompt}>
                  <Text style={styles.accountPromptText}>Already have an account?</Text>
                  <Link href="/login" style={styles.accountPromptLink}>
                    Sign In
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
