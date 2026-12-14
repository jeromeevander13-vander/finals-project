import { useCallback, useEffect, useMemo, useState } from 'react';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { Animated, Platform, StyleSheet, View } from 'react-native';

import { ErrorBanner } from '@/components/error-banner';
import { LaunchScreen } from '@/components/launch-screen';
import { Colors, SpacingTokens } from '@/constants/theme';
import { CatalogProvider } from '@/hooks/use-catalog';
import { AuthProvider, useAuth } from '@/hooks/use-auth';
import { AppThemeProvider, useAppTheme } from '@/theme/app-theme';

function RootStack() {
  const { isLoading, restoreError, restoreSession } = useAuth();
  const { mode, palette } = useAppTheme();
  const navigationTheme = useMemo(() => {
    const baseTheme = mode === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...baseTheme,
      colors: {
        ...baseTheme.colors,
        primary: palette.orange,
        background: palette.background,
        card: palette.surface,
        text: palette.ink,
        border: palette.border,
        notification: palette.red,
      },
    };
  }, [mode, palette]);
  const [minimumLaunchTimeElapsed, setMinimumLaunchTimeElapsed] = useState(false);
  const [isLaunchScreenVisible, setIsLaunchScreenVisible] = useState(true);
  const [appOpacity] = useState(() => new Animated.Value(0));
  const canRevealApp = !isLoading && minimumLaunchTimeElapsed;

  useEffect(() => {
    const timer = setTimeout(() => setMinimumLaunchTimeElapsed(true), 1100);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!canRevealApp) {
      return;
    }

    const animation = Animated.timing(appOpacity, {
      toValue: 1,
      duration: 420,
      useNativeDriver: Platform.OS !== 'web',
    });

    animation.start();

    return () => animation.stop();
  }, [appOpacity, canRevealApp]);

  const dismissLaunchScreen = useCallback(() => {
    setIsLaunchScreenVisible(false);
  }, []);

  return (
    <View style={styles.root}>
      {!isLoading && (
        <Animated.View style={[styles.appContent, { opacity: appOpacity }]}>
          {restoreError ? (
            <View style={[styles.error, { backgroundColor: palette.background }]}>
              <ErrorBanner message={restoreError} onRetry={() => void restoreSession()} />
            </View>
          ) : (
            <ThemeProvider value={navigationTheme}>
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: palette.background },
                }}
              />
            </ThemeProvider>
          )}
        </Animated.View>
      )}
      {isLaunchScreenVisible && (
        <LaunchScreen
          onDismiss={dismissLaunchScreen}
          shouldDismiss={canRevealApp}
        />
      )}
    </View>
  );
}

export default function RootLayout() {
  return (
    <View style={styles.root}>
      <AppThemeProvider>
        <AuthProvider>
          <CatalogProvider>
            <RootStack />
          </CatalogProvider>
        </AuthProvider>
      </AppThemeProvider>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  appContent: {
    flex: 1,
  },
  error: {
    flex: 1,
    justifyContent: 'center',
    padding: SpacingTokens.lg,
    backgroundColor: Colors.light.background,
  },
});
