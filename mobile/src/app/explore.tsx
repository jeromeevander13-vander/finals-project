import { Redirect } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { CustomerShopScreen } from '@/components/customer-shop-screen';
import { useAuth } from '@/hooks/use-auth';

export default function ExploreScreen() {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated) {
    return (
      <View style={styles.root}>
        <Redirect href="/login" />
      </View>
    );
  }

  if (user?.role === 'admin') {
    return (
      <View style={styles.root}>
        <Redirect href="/admin" />
      </View>
    );
  }

  if (user?.role === 'rider') {
    return (
      <View style={styles.root}>
        <Redirect href="/deliveries" />
      </View>
    );
  }

  return <CustomerShopScreen />;
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
