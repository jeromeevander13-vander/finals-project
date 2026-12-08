import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { PropsWithChildren } from 'react';

import { apiFetch, fetchCurrentUser, login, register } from '@/api/client';
import { getAuthToken, removeAuthToken } from '@/api/storage';

type AuthContextValue = {
  isAuthenticated: boolean;
  isLoading: boolean;
  restoreError: string | null;
  restoreSession: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (
    name: string,
    email: string,
    password: string,
    passwordConfirmation: string,
  ) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'An unexpected authentication error occurred.';
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [restoreError, setRestoreError] = useState<string | null>(null);

  const restoreSession = useCallback(async () => {
    setIsLoading(true);
    setRestoreError(null);

    try {
      const savedToken = await getAuthToken();

      if (!savedToken) {
        setToken(null);
        return;
      }

      try {
        await fetchCurrentUser();
        setToken(savedToken);
      } catch (error) {
        if (!(error instanceof Error) || error.message !== 'Unauthorized') {
          throw error;
        }

        await removeAuthToken();
        setToken(null);
      }
    } catch (error) {
      setToken(null);
      setRestoreError(errorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  const signIn = useCallback(async (email: string, password: string) => {
    await login(email, password);
    const savedToken = await getAuthToken();

    if (!savedToken) {
      throw new Error('Login succeeded, but the authentication token was not saved.');
    }

    setToken(savedToken);
  }, []);

  const signUp = useCallback(
    async (name: string, email: string, password: string, passwordConfirmation: string) => {
      await register(name, email, password, passwordConfirmation);
      const savedToken = await getAuthToken();

      if (!savedToken) {
        throw new Error('Registration succeeded, but the authentication token was not saved.');
      }

      setToken(savedToken);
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
  }, []);

  const value = useMemo(
    () => ({
      isAuthenticated: Boolean(token),
      isLoading,
      restoreError,
      restoreSession,
      signIn,
      signUp,
      signOut,
    }),
    [isLoading, restoreError, restoreSession, signIn, signUp, signOut, token],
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
