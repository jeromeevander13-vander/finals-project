import { create, isAxiosError } from 'axios';

import { getApiBaseUrl } from './config';
import { getAuthToken, removeAuthToken } from './storage';

export const apiClient = create({
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

let unauthorizedHandler: (() => void) | null = null;

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

apiClient.interceptors.request.use(async (config) => {
  config.baseURL = getApiBaseUrl();
  const token = await getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (
      isAxiosError(error) &&
      error.response?.status === 401 &&
      error.config?.headers?.Authorization
    ) {
      await removeAuthToken();
      unauthorizedHandler?.();
    }

    return Promise.reject(error);
  },
);

export function apiErrorMessage(error: unknown, fallback: string): string {
  if (isAxiosError(error)) {
    const data = error.response?.data as
      | { message?: string; errors?: Record<string, string[]> }
      | undefined;
    const validationMessage = data?.errors
      ? Object.values(data.errors).flat()[0]
      : undefined;
    return (
      validationMessage ||
      data?.message ||
      (error.code === 'ECONNABORTED'
        ? 'The server took too long to respond. Please try again.'
        : error.message === 'Network Error'
          ? "Unable to reach the API. Check the server and EXPO_PUBLIC_API_URL; Expo Go needs your computer's LAN IP."
          : fallback)
    );
  }

  return error instanceof Error ? error.message : fallback;
}
