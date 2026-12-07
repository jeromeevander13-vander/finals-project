import { Redirect } from 'expo-router';

import { useAuth } from '@/hooks/use-auth';

export default function IndexScreen() {
  const { isAuthenticated } = useAuth();

  return <Redirect href={isAuthenticated ? '/deliveries' : '/login'} />;
}
