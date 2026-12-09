import { Redirect } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useAuth } from '@/hooks/use-auth';

export default function IndexScreen() {
  const { isAuthenticated, user } = useAuth();

  return (
    <View style={styles.root}>
      <Redirect
        href={
          isAuthenticated
            ? user?.role === 'admin'
              ? '/admin'
              : '/deliveries'
            : '/login'
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
