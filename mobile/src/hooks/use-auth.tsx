import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { PropsWithChildren } from 'react';

import {
  exchangeVerificationTicket,
  fetchCurrentUser,
  login,
  logout,
  register,
  updateProfile as updateProfileRequest,
} from '@/api/client';
import { setUnauthorizedHandler } from '@/api/http';
import type { ApiUser } from '@/api/client';
import { getAuthToken, removeAuthToken } from '@/api/storage';

export type AuthUser = Omit<ApiUser, 'role'> & {
  role: 'admin' | 'rider' | 'customer' | 'staff';
};

type AuthContextValue = {
  isAuthenticated: boolean;
  user: AuthUser | null;
  isLoading: boolean;
  restoreError: string | null;
  restoreSession: () => Promise<void>;
  signIn: (email: string, password: string, rememberMe?: boolean) => Promise<void>;
  completeEmailVerification: (ticket: string) => Promise<AuthUser>;
  signUp: (
    name: string,
    email: string,
    password: string,
    passwordConfirmation: string,
  ) => Promise<void>;
  updateProfile: (name: string, phone: string | null) => Promise<AuthUser>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function normalizeUser(user: ApiUser): AuthUser {
  const role = user.role?.toLowerCase();
  return {
    ...user,
    role:
      role === 'admin' || role === 'rider' || role === 'staff'
        ? role
        : 'customer',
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

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setToken(null);
      setUser(null);
    });

    return () => setUnauthorizedHandler(null);
  }, []);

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
    void Promise.resolve().then(restoreSession);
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
    const verifiedUser = normalizeUser(response.user);
    setToken(response.token);
    setUser(verifiedUser);
    return verifiedUser;
  }, []);

  const signUp = useCallback(
    async (name: string, email: string, password: string, passwordConfirmation: string) => {
      await register(name, email, password, passwordConfirmation);
    },
    [],
  );

  const updateProfile = useCallback(async (name: string, phone: string | null) => {
    const response = await updateProfileRequest({ name, phone });
    const updatedUser = normalizeUser(response.user);
    setUser(updatedUser);
    return updatedUser;
  }, []);

  const signOut = useCallback(async () => {
    try {
      await logout();
    } finally {
      setToken(null);
      setUser(null);
    }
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
      updateProfile,
      signOut,
    }),
    [
      isLoading,
      restoreError,
      restoreSession,
      signIn,
      completeEmailVerification,
      signUp,
      updateProfile,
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
