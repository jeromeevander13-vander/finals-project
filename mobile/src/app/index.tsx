import { Redirect } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { useAuth } from '@/hooks/use-auth';

export default function IndexScreen() {
  const { isAuthenticated } = useAuth();

  return (
    <View style={styles.root}>
      <Redirect href={isAuthenticated ? '/deliveries' : '/login'} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
