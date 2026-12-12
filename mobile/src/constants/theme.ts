/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

export const Colors = {
  light: {
    text: '#1A1D24',
    background: '#F5F6F8',
    backgroundElement: '#FFFFFF',
    backgroundSelected: '#FCE9E4',
    textSecondary: '#6B7280',
    primary: '#EE4D2D',
    border: '#E5E7EB',
  },
  dark: {
    text: '#ffffff',
    background: '#000000',
    backgroundElement: '#212225',
    backgroundSelected: '#2E3135',
    textSecondary: '#B0B4BA',
    primary: '#EE4D2D',
    border: '#34373D',
  },
} as const;

export const AuthColors = {
  background: '#10110C',
  card: '#0D100A',
  primary: '#DFFF4F',
  text: '#F3F4EC',
  textSecondary: '#9A9D91',
  border: '#292C24',
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export type DeliveryStatus =
  | 'Pending'
  | 'Picked Up'
  | 'Out for Delivery'
  | 'Delivered'
  | 'Failed';

export const StatusBadgeColors: Record<
  DeliveryStatus,
  { backgroundColor: string; color: string }
> = {
  Pending: { backgroundColor: '#FFF4E5', color: '#B45309' },
  'Picked Up': { backgroundColor: '#EDE9FE', color: '#6D28D9' },
  'Out for Delivery': { backgroundColor: '#E0F2FE', color: '#0369A1' },
  Delivered: { backgroundColor: '#DCFCE7', color: '#15803D' },
  Failed: { backgroundColor: '#FEE2E2', color: '#B91C1C' },
};

export const BorderRadius = {
  card: 12,
  control: 10,
  pill: 999,
} as const;

export const SpacingTokens = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
