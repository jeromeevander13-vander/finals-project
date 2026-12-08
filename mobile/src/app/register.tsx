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
  const { isAuthenticated, signUp } = useAuth();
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
    } catch (error) {
      setFormError(getErrorMessage(error));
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
            <AuthHeader activeScreen="register" />

            <View style={styles.content}>
              <View style={styles.card}>
                <View style={styles.cardHeading}>
                  <Text style={styles.cardTitle}>Join the rider crew</Text>
                  <Text style={styles.cardDescription}>
                    Create your GrabIt rider account and start delivering.
                  </Text>
                </View>

                <View style={styles.form}>
                  <View style={styles.field}>
                    <Text style={styles.label}>Full Name</Text>
                    <TextInput
                      accessibilityLabel="Full name"
                      autoCapitalize="words"
                      autoComplete="name"
                      onChangeText={(value) => {
                        setName(value);
                        setFormError(null);
                      }}
                      placeholder="Your full name"
                      placeholderTextColor={Colors.light.textSecondary}
                      returnKeyType="next"
                      style={styles.input}
                      textContentType="name"
                      value={name}
                    />
                  </View>

                  <View style={styles.field}>
                    <Text style={styles.label}>Email Address</Text>
                    <TextInput
                      accessibilityLabel="Email address"
                      autoCapitalize="none"
                      autoComplete="email"
                      keyboardType="email-address"
                      onChangeText={(value) => {
                        setEmail(value);
                        setFormError(null);
                      }}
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
                        autoCapitalize="none"
                        autoComplete="new-password"
                        onChangeText={(value) => {
                          setPassword(value);
                          setFormError(null);
                        }}
                        placeholder="At least 8 characters"
                        placeholderTextColor={Colors.light.textSecondary}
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
                    <Text style={styles.label}>Confirm Password</Text>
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
                        placeholder="Re-enter your password"
                        placeholderTextColor={Colors.light.textSecondary}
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
                    title="Create Rider Account"
                    loading={isSubmitting}
                    onPress={() => void handleSubmit()}
                  />
                </View>
              </View>

              <Text style={styles.footer}>A better way to deliver starts here.</Text>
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
