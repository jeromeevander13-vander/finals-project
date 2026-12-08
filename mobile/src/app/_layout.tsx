import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { ActivityIndicator, StyleSheet, Text, View, useColorScheme } from 'react-native';

import { ErrorBanner } from '@/components/error-banner';
import { Colors, SpacingTokens } from '@/constants/theme';
import { AuthProvider, useAuth } from '@/hooks/use-auth';

function RootStack() {
  const { isLoading, restoreError, restoreSession } = useAuth();
  const colorScheme = useColorScheme();

  if (isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={Colors.light.primary} />
        <Text style={styles.loadingText}>Restoring your session...</Text>
      </View>
    );
  }

  if (restoreError) {
    return (
      <View style={styles.error}>
        <ErrorBanner message={restoreError} onRetry={() => void restoreSession()} />
      </View>
    );
  }

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: StyleSheet.flatten(styles.stackContent),
        }}
      />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <RootStack />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  stackContent: {
    backgroundColor: Colors.light.background,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SpacingTokens.md,
    backgroundColor: Colors.light.background,
  },
  loadingText: {
    color: Colors.light.textSecondary,
    fontSize: 15,
  },
  error: {
    flex: 1,
    justifyContent: 'center',
    padding: SpacingTokens.lg,
    backgroundColor: Colors.light.background,
  },
});
