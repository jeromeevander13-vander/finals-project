import { Redirect } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GrabitAdminDashboard } from '@/components/grabit-admin-dashboard';
import { useAuth } from '@/hooks/use-auth';

export default function AdminScreen() {
  const { isAuthenticated, user, signOut } = useAuth();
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
      <View style={styles.screenRoot}>
        <Redirect href="/login" />
      </View>
    );
  }

  if (user?.role !== 'admin') {
    return (
      <View style={styles.screenRoot}>
        <Redirect href="/deliveries" />
      </View>
    );
  }

  return (
    <View style={styles.screenRoot}>
      <SafeAreaView style={styles.safeArea}>
        <GrabitAdminDashboard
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
