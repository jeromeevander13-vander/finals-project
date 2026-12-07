import AsyncStorage from '@react-native-async-storage/async-storage';

const AUTH_TOKEN_KEY = 'auth_token';

export function saveAuthToken(token: string): Promise<void> {
  return AsyncStorage.setItem(AUTH_TOKEN_KEY, token);
}

export function getAuthToken(): Promise<string | null> {
  return AsyncStorage.getItem(AUTH_TOKEN_KEY);
}

export function removeAuthToken(): Promise<void> {
  return AsyncStorage.removeItem(AUTH_TOKEN_KEY);
}
