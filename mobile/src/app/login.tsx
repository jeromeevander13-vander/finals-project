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

import { AuthHeader } from '@/components/auth-header';
import { PrimaryButton } from '@/components/primary-button';
import { BorderRadius, Colors, SpacingTokens, StatusBadgeColors } from '@/constants/theme';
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

  async function handleSubmit() {
    setIsSubmitting(true);
    setServerError(null);

    try {
      await signIn(email.trim(), password);
    } catch (error) {
      setServerError(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isAuthenticated) {
    return (
      <View style={styles.screenRoot}>
        <Redirect href="/deliveries" />
      </View>
    );
  }

  return (
    <View style={styles.screenRoot}>
      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.keyboardAvoidingView}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled">
            <AuthHeader activeScreen="login" />

            <View style={styles.content}>
              <View style={styles.card}>
                <View style={styles.cardHeading}>
                  <Text style={styles.cardTitle}>Welcome back, rider</Text>
                  <Text style={styles.cardDescription}>
                    Log in to manage your deliveries and get moving.
                  </Text>
                </View>

                <View style={styles.form}>
                  <View style={styles.field}>
                    <Text style={styles.label}>Email Address</Text>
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

                  {serverError && (
                    <View accessibilityRole="alert" style={styles.errorAlert}>
                      <Text style={styles.errorText}>{serverError}</Text>
                    </View>
                  )}

                  <PrimaryButton
                    title="Log In"
                    loading={isSubmitting}
                    disabled={!email.trim() || !password}
                    onPress={() => void handleSubmit()}
                  />
                </View>
              </View>

              <Text style={styles.footer}>Fast, secure access for GrabIt delivery partners.</Text>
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
  },
  safeArea: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  keyboardAvoidingView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: SpacingTokens.xl,
  },
  content: {
    width: '100%',
    maxWidth: 460,
    alignSelf: 'center',
    gap: SpacingTokens.lg,
    paddingHorizontal: SpacingTokens.lg,
    paddingTop: SpacingTokens.xl,
  },
  card: {
    gap: SpacingTokens.lg,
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
  cardHeading: {
    gap: SpacingTokens.xs,
  },
  cardTitle: {
    color: Colors.light.text,
    fontSize: 22,
    fontWeight: '800',
  },
  cardDescription: {
    color: Colors.light.textSecondary,
    fontSize: 14,
    lineHeight: 20,
  },
  form: {
    gap: SpacingTokens.md,
  },
  field: {
    gap: SpacingTokens.xs,
  },
  label: {
    color: Colors.light.text,
    fontSize: 14,
    fontWeight: '700',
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
    fontWeight: '700',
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
  footer: {
    color: Colors.light.textSecondary,
    fontSize: 13,
    textAlign: 'center',
  },
});
