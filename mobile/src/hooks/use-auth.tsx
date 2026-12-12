import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { PropsWithChildren } from 'react';

import {
  apiFetch,
  exchangeVerificationTicket,
  fetchCurrentUser,
  login,
  register,
} from '@/api/client';
import type { ApiUser } from '@/api/client';
import { getAuthToken, removeAuthToken } from '@/api/storage';

export type AuthUser = Omit<ApiUser, 'role'> & {
  role: 'admin' | 'client';
};

type AuthContextValue = {
  isAuthenticated: boolean;
  user: AuthUser | null;
  isLoading: boolean;
  restoreError: string | null;
  restoreSession: () => Promise<void>;
  signIn: (email: string, password: string, rememberMe?: boolean) => Promise<void>;
  completeEmailVerification: (ticket: string) => Promise<void>;
  signUp: (
    name: string,
    email: string,
    password: string,
    passwordConfirmation: string,
  ) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function normalizeUser(user: ApiUser): AuthUser {
  return {
    ...user,
    role: user.role?.toLowerCase() === 'admin' ? 'admin' : 'client',
  };
}

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'An unexpected authentication error occurred.';
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [restoreError, setRestoreError] = useState<string | null>(null);

  const restoreSession = useCallback(async () => {
    setIsLoading(true);
    setRestoreError(null);

    try {
      const savedToken = await getAuthToken();

      if (!savedToken) {
        setToken(null);
        setUser(null);
        return;
      }

      try {
        const response = await fetchCurrentUser();
        setUser(normalizeUser(response.user));
        setToken(savedToken);
      } catch (error) {
        if (!(error instanceof Error) || error.message !== 'Unauthorized') {
          throw error;
        }

        await removeAuthToken();
        setToken(null);
        setUser(null);
      }
    } catch (error) {
      setToken(null);
      setUser(null);
      setRestoreError(errorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  const signIn = useCallback(async (email: string, password: string, rememberMe = false) => {
    const response = await login(email, password, rememberMe);
    const savedToken = await getAuthToken();

    if (!savedToken) {
      throw new Error('Login succeeded, but the authentication token was not saved.');
    }

    setToken(savedToken);
    setUser(normalizeUser(response.user));
  }, []);

  const completeEmailVerification = useCallback(async (ticket: string) => {
    const response = await exchangeVerificationTicket(ticket);
    setToken(response.token);
    setUser(normalizeUser(response.user));
  }, []);

  const signUp = useCallback(
    async (name: string, email: string, password: string, passwordConfirmation: string) => {
      await register(name, email, password, passwordConfirmation);
    },
    [],
  );

  const signOut = useCallback(async () => {
    const response = await apiFetch('/mobile/logout', { method: 'POST' });

    if (response.status !== 401 && !response.ok) {
      throw new Error(`Unable to sign out (${response.status}).`);
    }

    await removeAuthToken();
    setToken(null);
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({
      isAuthenticated: Boolean(token),
      user,
      isLoading,
      restoreError,
      restoreSession,
      signIn,
      completeEmailVerification,
      signUp,
      signOut,
    }),
    [
      isLoading,
      restoreError,
      restoreSession,
      signIn,
      completeEmailVerification,
      signUp,
      signOut,
      token,
      user,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }

  return context;
}
