import { Redirect } from 'expo-router';
import { RiderDeliveriesScreen } from '@/components/rider-deliveries-screen';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useAuth } from '@/hooks/use-auth';

export default function DeliveriesScreen() {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated) {
    return (
      <View style={styles.screenRoot}>
        <Redirect href="/login" />
      </View>
    );
  }

  if (user?.role === 'admin') {
    return (
      <View style={styles.screenRoot}>
        <Redirect href="/admin" />
      </View>
    );
  }

  if (user?.role !== 'rider') {
    return (
      <View style={styles.screenRoot}>
        <Redirect href="/" />
      </View>
    );
  }

  return (
    <View style={styles.screenRoot}>
      <SafeAreaView style={styles.safeArea}>
        <RiderDeliveriesScreen />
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
