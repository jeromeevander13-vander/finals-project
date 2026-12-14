import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const AUTH_TOKEN_KEY = 'auth_token';
let inMemoryAuthToken: string | null = null;

export async function saveAuthToken(token: string, persist = true): Promise<void> {
  if (Platform.OS === 'web') {
    if (persist) {
      await AsyncStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      await AsyncStorage.removeItem(AUTH_TOKEN_KEY);
    }
    inMemoryAuthToken = token;
    return;
  }

  if (persist) {
    await SecureStore.setItemAsync(AUTH_TOKEN_KEY, token);
  } else {
    await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
  }
  inMemoryAuthToken = token;
}

export async function getAuthToken(): Promise<string | null> {
  if (inMemoryAuthToken) {
    return inMemoryAuthToken;
  }

  inMemoryAuthToken =
    Platform.OS === 'web'
      ? await AsyncStorage.getItem(AUTH_TOKEN_KEY)
      : await SecureStore.getItemAsync(AUTH_TOKEN_KEY);
  return inMemoryAuthToken;
}

export async function removeAuthToken(): Promise<void> {
  inMemoryAuthToken = null;
  if (Platform.OS === 'web') {
    await AsyncStorage.removeItem(AUTH_TOKEN_KEY);
  } else {
    await SecureStore.deleteItemAsync(AUTH_TOKEN_KEY);
  }
}
