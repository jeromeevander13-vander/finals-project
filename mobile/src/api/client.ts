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

  return fetch(`${getApiBaseUrl()}${normalizedPath}`, {
    ...options,
    headers,
  });
}

export async function login(email: string, password: string) {
  const response = await apiFetch('/login', {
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

export async function fetchCurrentUser() {
  const response = await apiFetch('/user');

  if (!response.ok) {
    throw new Error('Unauthorized');
  }

  return response.json();
}