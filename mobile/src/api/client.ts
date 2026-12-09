import { getApiBaseUrl } from './config';
import { getAuthToken, saveAuthToken } from './storage';

export async function apiFetch(path: string, options: RequestInit = {}): Promise<Response> {
  const headers = new Headers(options.headers);
  headers.set('Accept', 'application/json');

  const token = await getAuthToken();
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const baseUrl = getApiBaseUrl();

  try {
    return await fetch(`${baseUrl}${normalizedPath}`, {
      ...options,
      headers,
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        "Unable to reach the API. Start the Laravel server and verify EXPO_PUBLIC_API_URL is reachable. Expo Go needs your computer's LAN IP.",
      );
    }

    throw error;
  }
}

export async function login(email: string, password: string) {
  const response = await apiFetch('/mobile/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  });
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Login failed');
  }

  await saveAuthToken(data.token);
  return data;
}

export async function register(
  name: string,
  email: string,
  password: string,
  passwordConfirmation: string,
) {
  const response = await apiFetch('/mobile/register', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name,
      email,
      password,
      password_confirmation: passwordConfirmation,
    }),
  });
  const data = (await response.json()) as {
    message?: string;
    errors?: Record<string, string[]>;
    token?: string;
  };

  if (!response.ok) {
    const validationMessage = data.errors ? Object.values(data.errors).flat()[0] : undefined;
    throw new Error(validationMessage || data.message || 'Registration failed');
  }

  if (!data.token) {
    throw new Error('Registration succeeded, but no authentication token was returned.');
  }

  await saveAuthToken(data.token);
  return data;
}

export async function fetchCurrentUser() {
  const response = await apiFetch('/mobile/me');

  if (response.status === 401) {
    throw new Error('Unauthorized');
  }

  if (!response.ok) {
    throw new Error(`Unable to validate the session (${response.status}).`);
  }

  return response.json();
}