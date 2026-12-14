import { Redirect } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AdminDashboard } from '@/components/admin-dashboard';
import { useAuth } from '@/hooks/use-auth';
import { useAppTheme } from '@/theme/app-theme';

export default function AdminScreen() {
  const { isAuthenticated, user, signOut } = useAuth();
  const { palette } = useAppTheme();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  async function handleSignOut() {
    setIsSigningOut(true);
    setSignOutError(null);

    try {
      await signOut();
    } catch (error) {
      setSignOutError(
        error instanceof Error ? error.message : 'Unable to sign out. Please try again.',
      );
    } finally {
      setIsSigningOut(false);
    }
  }

  if (!isAuthenticated) {
    return (
      <View style={[styles.screenRoot, { backgroundColor: palette.background }]}>
        <Redirect href="/login" />
      </View>
    );
  }

  if (user?.role !== 'admin') {
    return (
      <View style={[styles.screenRoot, { backgroundColor: palette.background }]}>
        <Redirect href="/deliveries" />
      </View>
    );
  }

  return (
    <View style={[styles.screenRoot, { backgroundColor: palette.background }]}>
      <SafeAreaView style={[styles.safeArea, { backgroundColor: palette.background }]}>
        <AdminDashboard
          user={user}
          isSigningOut={isSigningOut}
          onSignOut={() => void handleSignOut()}
          signOutError={signOutError}
        />
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  screenRoot: {
    flex: 1,
    backgroundColor: '#FAF6F2',
  },
  safeArea: {
    flex: 1,
    backgroundColor: '#FAF6F2',
  },
});
