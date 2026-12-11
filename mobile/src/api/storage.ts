import AsyncStorage from '@react-native-async-storage/async-storage';

const AUTH_TOKEN_KEY = 'auth_token';
let inMemoryAuthToken: string | null = null;

export async function saveAuthToken(token: string, persist = true): Promise<void> {
  if (persist) {
    await AsyncStorage.setItem(AUTH_TOKEN_KEY, token);
  } else {
    await AsyncStorage.removeItem(AUTH_TOKEN_KEY);
  }

  inMemoryAuthToken = token;
}

export async function getAuthToken(): Promise<string | null> {
  return inMemoryAuthToken ?? AsyncStorage.getItem(AUTH_TOKEN_KEY);
}

export async function removeAuthToken(): Promise<void> {
  await AsyncStorage.removeItem(AUTH_TOKEN_KEY);
  inMemoryAuthToken = null;
}
