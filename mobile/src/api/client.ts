import { getApiBaseUrl } from './config';
import { getAuthToken, saveAuthToken } from './storage';

export type ApiUser = {
  id: number;
  name: string;
  email: string;
  role?: string | null;
};

type AuthResponse = {
  message?: string;
  code?: string;
  token?: string;
  user?: ApiUser;
  errors?: Record<string, string[]>;
};

export class ApiError extends Error {
  constructor(
    message: string,
    readonly code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function readApiResponse<T>(response: Response): Promise<T> {
  const body = await response.text();

  if (!body.trim()) {
    throw new Error(
      `The API returned an empty response (HTTP ${response.status}). Check that Laravel is running and review its server output.`,
    );
  }

  try {
    return JSON.parse(body) as T;
  } catch (error) {
    if (!(error instanceof SyntaxError)) {
      throw error;
    }

    throw new Error(
      `The API returned a non-JSON response (HTTP ${response.status}). Check the API URL and Laravel server output.`,
    );
  }
}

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

export async function login(
  email: string,
  password: string,
  rememberMe = true,
): Promise<{ token: string; user: ApiUser }> {
  const response = await apiFetch('/mobile/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  });
  const data = await readApiResponse<AuthResponse>(response);

  if (!response.ok) {
    throw new ApiError(data.message || 'Login failed', data.code);
  }

  if (!data.token || !data.user) {
    throw new Error('Login succeeded, but the server did not return a user and token.');
  }

  await saveAuthToken(data.token, rememberMe);
  return { token: data.token, user: data.user };
}

export async function register(
  name: string,
  email: string,
  password: string,
  passwordConfirmation: string,
): Promise<void> {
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
  const data = await readApiResponse<AuthResponse>(response);

  if (!response.ok) {
    const validationMessage = data.errors ? Object.values(data.errors).flat()[0] : undefined;
    throw new Error(validationMessage || data.message || 'Registration failed');
  }
}

export async function resendVerificationEmail(email: string): Promise<void> {
  const response = await apiFetch('/mobile/email/verification-notification', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email }),
  });
  const data = await readApiResponse<AuthResponse>(response);

  if (!response.ok) {
    const validationMessage = data.errors ? Object.values(data.errors).flat()[0] : undefined;
    throw new Error(validationMessage || data.message || 'Unable to resend the verification email.');
  }
}

export async function exchangeVerificationTicket(
  ticket: string,
): Promise<{ token: string; user: ApiUser }> {
  const response = await apiFetch('/mobile/email/verification-login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ ticket }),
  });
  const data = await readApiResponse<AuthResponse>(response);

  if (!response.ok) {
    throw new ApiError(data.message || 'Unable to sign in after verification.', data.code);
  }

  if (!data.token || !data.user) {
    throw new Error('Verification succeeded, but the server did not return a user and token.');
  }

  await saveAuthToken(data.token);
  return { token: data.token, user: data.user };
}

export async function fetchCurrentUser(): Promise<{ user: ApiUser }> {
  const response = await apiFetch('/mobile/me');

  if (response.status === 401 || response.status === 403) {
    throw new Error('Unauthorized');
  }

  if (!response.ok) {
    throw new Error(`Unable to validate the session (${response.status}).`);
  }

  const data = await readApiResponse<{ user?: ApiUser }>(response);

  if (!data.user) {
    throw new Error('The server did not return the signed-in user.');
  }

  return { user: data.user };
}