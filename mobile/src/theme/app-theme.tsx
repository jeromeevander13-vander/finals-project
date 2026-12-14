import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { PropsWithChildren } from 'react';

export type AppThemeMode = 'light' | 'dark';

export type AppThemePalette = {
  background: string;
  surface: string;
  surfaceAlt: string;
  ink: string;
  muted: string;
  mutedSecondary: string;
  border: string;
  orange: string;
  green: string;
  blue: string;
  red: string;
  white: string;
  softOrange: string;
  successBg: string;
  successText: string;
  dangerBg: string;
  dangerText: string;
  infoBg: string;
  infoText: string;
  warningBg: string;
  warningText: string;
  shadow: string;
  errorBorder: string;
  errorBg: string;
  errorText: string;
  metricOrangeBg: string;
  metricGreenBg: string;
  metricBlueBg: string;
  metricRedBg: string;
  pendingBg: string;
  pendingBorder: string;
  pendingIconBg: string;
  accentBorder: string;
  accentSoft: string;
  subtle: string;
  handle: string;
  selectedChipBg: string;
  selectedChipText: string;
};

export const lightPalette: AppThemePalette = {
  background: '#F6F5F1',
  surface: '#FFFFFF',
  surfaceAlt: '#ECEAE4',
  ink: '#29251F',
  muted: '#8B837A',
  mutedSecondary: '#A09A92',
  border: '#EAE6DF',
  orange: '#E96B2C',
  green: '#2A8A57',
  blue: '#4C75B9',
  red: '#C34C3D',
  white: '#FFFFFF',
  softOrange: '#FFF0E6',
  successBg: '#E8F5EC',
  successText: '#267342',
  dangerBg: '#FCEBE8',
  dangerText: '#B84235',
  infoBg: '#EAF2FF',
  infoText: '#3562A8',
  warningBg: '#FFF2E5',
  warningText: '#B55A22',
  shadow: '#3A332C',
  errorBorder: '#F1C9C2',
  errorBg: '#FFF2EF',
  errorText: '#A53D30',
  metricOrangeBg: '#FFF0E6',
  metricGreenBg: '#E9F5ED',
  metricBlueBg: '#EDF2FC',
  metricRedBg: '#FCEDEB',
  pendingBg: '#FFF8F0',
  pendingBorder: '#F2E0CD',
  pendingIconBg: '#FFEBDC',
  accentBorder: '#F3D4C1',
  accentSoft: '#FFF9F5',
  subtle: '#B6AEA4',
  handle: '#D8D2CA',
  selectedChipBg: '#29251F',
  selectedChipText: '#FFFFFF',
};

export const darkPalette: AppThemePalette = {
  background: '#111512',
  surface: '#1B211D',
  surfaceAlt: '#252C27',
  ink: '#F1F4EF',
  muted: '#A5AEA7',
  mutedSecondary: '#818B83',
  border: '#343D36',
  orange: '#F18349',
  green: '#62C184',
  blue: '#81A9F2',
  red: '#F08073',
  white: '#FFFFFF',
  softOrange: '#38271D',
  successBg: '#1E3526',
  successText: '#8AD49F',
  dangerBg: '#3A2523',
  dangerText: '#F09084',
  infoBg: '#202F43',
  infoText: '#9ABCF7',
  warningBg: '#3B2A1D',
  warningText: '#F5B079',
  shadow: '#000000',
  errorBorder: '#62413B',
  errorBg: '#342321',
  errorText: '#F3A69B',
  metricOrangeBg: '#38271D',
  metricGreenBg: '#1E3526',
  metricBlueBg: '#202F43',
  metricRedBg: '#3A2523',
  pendingBg: '#2A241F',
  pendingBorder: '#51402F',
  pendingIconBg: '#3B2A20',
  accentBorder: '#60412F',
  accentSoft: '#30251F',
  subtle: '#667067',
  handle: '#485149',
  selectedChipBg: '#E96B2C',
  selectedChipText: '#FFFFFF',
};

export const themeStorageKey = '@grabit/admin-theme';

type AppThemeContextValue = {
  mode: AppThemeMode;
  palette: AppThemePalette;
  toggleTheme: () => void;
  themeError: string | null;
};

const AppThemeContext = createContext<AppThemeContextValue | null>(null);

function messageFrom(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.';
}

export function useAppTheme(): AppThemeContextValue {
  const context = useContext(AppThemeContext);
  if (!context) {
    throw new Error('App theme context is unavailable.');
  }
  return context;
}

export function AppThemeProvider({ children }: PropsWithChildren) {
  const [mode, setMode] = useState<AppThemeMode>('light');
  const [themeReady, setThemeReady] = useState(false);
  const [themeError, setThemeError] = useState<string | null>(null);
  const palette = mode === 'dark' ? darkPalette : lightPalette;
  const toggleTheme = useCallback(() => {
    setMode((current) => (current === 'light' ? 'dark' : 'light'));
  }, []);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(themeStorageKey)
      .then((savedMode) => {
        if (active && (savedMode === 'light' || savedMode === 'dark')) {
          setMode(savedMode);
        }
      })
      .catch((storageError: unknown) => {
        if (active) {
          setThemeError(`Could not load the saved theme: ${messageFrom(storageError)}`);
        }
      })
      .finally(() => {
        if (active) {
          setThemeReady(true);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!themeReady) {
      return;
    }

    let active = true;
    AsyncStorage.setItem(themeStorageKey, mode)
      .then(() => {
        if (active) {
          setThemeError(null);
        }
      })
      .catch((storageError: unknown) => {
        if (active) {
          setThemeError(`Could not save the theme preference: ${messageFrom(storageError)}`);
        }
      });

    return () => {
      active = false;
    };
  }, [mode, themeReady]);

  const value = useMemo(
    () => ({ mode, palette, toggleTheme, themeError }),
    [mode, palette, toggleTheme, themeError],
  );

  return <AppThemeContext.Provider value={value}>{children}</AppThemeContext.Provider>;
}

export function formatCurrency(value: number | string | null): string {
  if (value === null || !Number.isFinite(Number(value))) {
    return '—';
  }

  return `₱${Number(value).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
