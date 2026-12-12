import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StyleSheet, View, useColorScheme } from 'react-native';

import { ErrorBanner } from '@/components/error-banner';
import { LaunchScreen } from '@/components/launch-screen';
import { Colors, SpacingTokens } from '@/constants/theme';
import { CatalogProvider } from '@/hooks/use-catalog';
import { AuthProvider, useAuth } from '@/hooks/use-auth';

function RootStack() {
  const { isLoading, restoreError, restoreSession } = useAuth();
  const colorScheme = useColorScheme();

  if (isLoading) {
    return <LaunchScreen />;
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
    <View style={styles.root}>
      <AuthProvider>
        <CatalogProvider>
          <RootStack />
        </CatalogProvider>
      </AuthProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  stackContent: {
    backgroundColor: Colors.light.background,
  },
  error: {
    flex: 1,
    justifyContent: 'center',
    padding: SpacingTokens.lg,
    backgroundColor: Colors.light.background,
  },
});
