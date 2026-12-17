import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { GrabitStorefront } from '@/components/grabit-storefront';
import { useAuth } from '@/hooks/use-auth';
import { useCatalog } from '@/hooks/use-catalog';
import { useAppTheme } from '@/theme/app-theme';

export function CustomerShopScreen() {
  const { signOut } = useAuth();
  const { cancelOrder } = useCatalog();
  const { palette } = useAppTheme();
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);

  async function handleSignOut() {
    setSignOutError(null);
    setIsSigningOut(true);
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

  return (
    <View style={[styles.screenRoot, { backgroundColor: palette.background }]}>
      <SafeAreaView style={[styles.safeArea, { backgroundColor: palette.background }]}>
        <GrabitStorefront
          isSigningOut={isSigningOut}
          onCancelOrder={async (orderId) => {
            await cancelOrder(orderId);
          }}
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