import { Redirect } from 'expo-router';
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

import { PrimaryButton } from '@/components/primary-button';
import {
  BorderRadius,
  Colors,
  SpacingTokens,
  StatusBadgeColors,
} from '@/constants/theme';
import { useAuth } from '@/hooks/use-auth';

function getErrorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unable to sign in. Please try again.';
}

export default function LoginScreen() {
  const { isAuthenticated, signIn } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function handleSubmit() {
    setIsSubmitting(true);
    setServerError(null);
    setSuccessMessage(null);

    try {
      await signIn(email.trim(), password);
      setSuccessMessage('You are signed in successfully.');
    } catch (error) {
      setServerError(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isAuthenticated) {
    return <Redirect href="/deliveries" />;
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardAvoidingView}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled">
          <View style={styles.content}>
            <View style={styles.header}>
              <View style={styles.brandMark}>
                <Text style={styles.brandMarkText}>R</Text>
              </View>
              <Text style={styles.appTitle}>Rider Portal</Text>
              <Text style={styles.subtitle}>Your deliveries, in motion.</Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>Welcome back</Text>
              <Text style={styles.cardDescription}>Sign in to continue to your rider account.</Text>

              <View style={styles.form}>
                <View style={styles.field}>
                  <Text style={styles.label}>Email address</Text>
                  <TextInput
                    accessibilityLabel="Email address"
                    autoCapitalize="none"
                    autoComplete="email"
                    keyboardType="email-address"
                    onChangeText={setEmail}
                    placeholder="you@example.com"
                    placeholderTextColor={Colors.light.textSecondary}
                    returnKeyType="next"
                    style={styles.input}
                    textContentType="emailAddress"
                    value={email}
                  />
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Password</Text>
                  <View style={styles.passwordInputWrapper}>
                    <TextInput
                      accessibilityLabel="Password"
                      autoComplete="password"
                      onChangeText={setPassword}
                      onSubmitEditing={() => void handleSubmit()}
                      placeholder="Enter your password"
                      placeholderTextColor={Colors.light.textSecondary}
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
                      style={({ pressed }) => [styles.visibilityButton, pressed && styles.pressed]}>
                      <Text style={styles.visibilityLabel}>{showPassword ? 'Hide' : 'Show'}</Text>
                    </Pressable>
                  </View>
                </View>

                {serverError && (
                  <View accessibilityRole="alert" style={styles.errorAlert}>
                    <Text style={styles.errorText}>{serverError}</Text>
                  </View>
                )}

                {successMessage && (
                  <View accessibilityRole="alert" style={styles.successAlert}>
                    <Text style={styles.successText}>{successMessage}</Text>
                  </View>
                )}

                <PrimaryButton
                  title="Sign in"
                  loading={isSubmitting}
                  disabled={!email.trim() || !password}
                  onPress={() => void handleSubmit()}
                />
              </View>
            </View>

            <Text style={styles.footer}>Secure access for delivery partners</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: SpacingTokens.lg,
  },
  content: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    gap: SpacingTokens.xl,
  },
  header: {
    alignItems: 'center',
    gap: SpacingTokens.xs,
  },
  brandMark: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SpacingTokens.xs,
    borderRadius: BorderRadius.card,
    backgroundColor: Colors.light.primary,
  },
  brandMarkText: {
    color: Colors.light.backgroundElement,
    fontSize: 24,
    fontWeight: '800',
  },
  appTitle: {
    color: Colors.light.text,
    fontSize: 28,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  subtitle: {
    color: Colors.light.textSecondary,
    fontSize: 15,
  },
  card: {
    gap: SpacingTokens.sm,
    padding: SpacingTokens.xl,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: BorderRadius.card,
    backgroundColor: Colors.light.backgroundElement,
    shadowColor: Colors.light.text,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  cardTitle: {
    color: Colors.light.text,
    fontSize: 22,
    fontWeight: '700',
  },
  cardDescription: {
    color: Colors.light.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
  form: {
    gap: SpacingTokens.md,
    marginTop: SpacingTokens.md,
  },
  field: {
    gap: SpacingTokens.xs,
  },
  label: {
    color: Colors.light.text,
    fontSize: 14,
    fontWeight: '600',
  },
  input: {
    minHeight: 50,
    paddingHorizontal: SpacingTokens.md,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: BorderRadius.control,
    backgroundColor: Colors.light.backgroundElement,
    color: Colors.light.text,
    fontSize: 16,
  },
  passwordInputWrapper: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: BorderRadius.control,
    backgroundColor: Colors.light.backgroundElement,
  },
  passwordInput: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    paddingLeft: SpacingTokens.md,
    color: Colors.light.text,
    fontSize: 16,
  },
  visibilityButton: {
    minHeight: 44,
    justifyContent: 'center',
    paddingHorizontal: SpacingTokens.md,
  },
  visibilityLabel: {
    color: Colors.light.primary,
    fontSize: 14,
    fontWeight: '600',
  },
  pressed: {
    opacity: 0.7,
  },
  errorAlert: {
    padding: SpacingTokens.md,
    borderRadius: BorderRadius.control,
    backgroundColor: StatusBadgeColors.Failed.backgroundColor,
  },
  errorText: {
    color: StatusBadgeColors.Failed.color,
    fontSize: 14,
    lineHeight: 20,
  },
  successAlert: {
    padding: SpacingTokens.md,
    borderRadius: BorderRadius.control,
    backgroundColor: StatusBadgeColors.Delivered.backgroundColor,
  },
  successText: {
    color: StatusBadgeColors.Delivered.color,
    fontSize: 14,
    lineHeight: 20,
  },
  footer: {
    color: Colors.light.textSecondary,
    fontSize: 13,
    textAlign: 'center',
  },
});
