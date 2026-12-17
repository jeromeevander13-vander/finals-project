import { isAxiosError } from 'axios';

import { apiClient, apiErrorMessage } from './http';
import { removeAuthToken, saveAuthToken } from './storage';

export type ApiUser = {
  id: number;
  name: string;
  email: string;
  phone?: string | null;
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

function throwRequestError(error: unknown, fallback: string): never {
  if (isAxiosError<AuthResponse>(error)) {
    throw new ApiError(
      apiErrorMessage(error, fallback),
      error.response?.data?.code,
    );
  }
  throw new Error(apiErrorMessage(error, fallback));
}

export async function login(
  email: string,
  password: string,
  rememberMe = true,
): Promise<{ token: string; user: ApiUser }> {
  try {
    const { data } = await apiClient.post<AuthResponse>('/v1/login', { email, password });
    if (!data.token || !data.user) {
      throw new Error('Login succeeded, but the server did not return a user and token.');
    }

    await saveAuthToken(data.token, rememberMe);
    return { token: data.token, user: data.user };
  } catch (error) {
    throwRequestError(error, 'Login failed.');
  }
}

export async function register(
  name: string,
  email: string,
  password: string,
  passwordConfirmation: string,
): Promise<void> {
  try {
    await apiClient.post('/mobile/register', {
      name,
      email,
      password,
      password_confirmation: passwordConfirmation,
    });
  } catch (error) {
    throwRequestError(error, 'Registration failed.');
  }
}

export async function resendVerificationEmail(email: string): Promise<void> {
  try {
    await apiClient.post('/mobile/email/verification-notification', { email });
  } catch (error) {
    throwRequestError(error, 'Unable to resend the verification email.');
  }
}

export async function exchangeVerificationTicket(
  ticket: string,
): Promise<{ token: string; user: ApiUser }> {
  try {
    const { data } = await apiClient.post<AuthResponse>('/mobile/email/verification-login', {
      ticket,
    });
    if (!data.token || !data.user) {
      throw new Error('Verification succeeded, but the server did not return a user and token.');
    }

    await saveAuthToken(data.token);
    return { token: data.token, user: data.user };
  } catch (error) {
    throwRequestError(error, 'Unable to sign in after verification.');
  }
}

export async function fetchCurrentUser(): Promise<{ user: ApiUser }> {
  try {
    const { data } = await apiClient.get<{ user?: ApiUser }>('/v1/me');
    if (!data.user) {
      throw new Error('The server did not return the signed-in user.');
    }
    return { user: data.user };
  } catch (error) {
    if (
      isAxiosError(error) &&
      (error.response?.status === 401 || error.response?.status === 403)
    ) {
      throw new Error('Unauthorized');
    }
    throw new Error(apiErrorMessage(error, 'Unable to validate the session.'));
  }
}

export async function updateProfile(input: {
  name: string;
  phone: string | null;
}): Promise<{ user: ApiUser }> {
  try {
    const { data } = await apiClient.patch<{ user?: ApiUser }>('/v1/me', input);
    if (!data.user) {
      throw new Error('The server did not return the updated profile.');
    }
    return { user: data.user };
  } catch (error) {
    throwRequestError(error, 'Unable to update your profile.');
  }
}

export async function cancelOrder(orderId: number | string): Promise<void> {
  try {
    await apiClient.patch(`/v1/orders/${orderId}/cancel`);
  } catch (error) {
    throwRequestError(error, 'Unable to cancel this order.');
  }
}

export async function logout(): Promise<void> {
  try {
    await apiClient.post('/v1/logout');
  } catch (error) {
    if (!isAxiosError(error) || error.response?.status !== 401) {
      throw new Error(apiErrorMessage(error, 'Unable to sign out.'));
    }
  } finally {
    await removeAuthToken();
  }
}