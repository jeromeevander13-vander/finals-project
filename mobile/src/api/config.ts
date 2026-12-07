const configuredApiUrl = process.env.EXPO_PUBLIC_API_URL;

export const API_BASE_URL = configuredApiUrl?.replace(/\/+$/, '') ?? '';

export function getApiBaseUrl(): string {
  if (!API_BASE_URL) {
    throw new Error('EXPO_PUBLIC_API_URL is not configured');
  }

  return API_BASE_URL;
}
