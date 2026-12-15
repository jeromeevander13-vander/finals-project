import { create, isAxiosError } from 'axios';

import { getApiBaseUrl } from './config';
import { getAuthToken, removeAuthToken } from './storage';

export const apiClient = create({
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
  timeout: 60000,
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
    const target = `${error.config?.baseURL ?? ''}${error.config?.url ?? ''}`;
    return (
      validationMessage ||
      data?.message ||
      `${error.code ?? 'ERR'}: ${error.message} -> ${target || 'NO_URL'}`
    );
  }

  return error instanceof Error ? error.message : fallback;
}