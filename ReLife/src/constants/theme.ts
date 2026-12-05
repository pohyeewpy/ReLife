import '@/global.css';

import { Platform } from 'react-native';

/**
 * ReLife custom 4-color palette:
 * - Seaweed:         #19B596
 * - Light Sea Green: #00BCAF
 * - White:           #FFFFFF
 * - Mint Leaf:       #59C9A5
 */
export const Palette = {
  seaweed: '#19B596',
  lightSeaGreen: '#00BCAF',
  white: '#FFFFFF',
  mintLeaf: '#59C9A5',
  ink: '#0B2E27',
  muted: '#4B6E66',
  border: '#BFE8DA',
  surfaceTint: '#F4FBF8',
  danger: '#C63636',
  dangerBg: '#FDE8E8',
} as const;

export const Colors = {
  light: {
    text: Palette.ink,
    background: Palette.white,
    backgroundElement: Palette.surfaceTint,
    backgroundSelected: '#DFF6EE',
    textSecondary: Palette.muted,
    primary: Palette.seaweed,
    accent: Palette.lightSeaGreen,
    mint: Palette.mintLeaf,
    border: Palette.border,
  },
  dark: {
    text: Palette.ink,
    background: Palette.white,
    backgroundElement: Palette.surfaceTint,
    backgroundSelected: '#DFF6EE',
    textSecondary: Palette.muted,
    primary: Palette.seaweed,
    accent: Palette.lightSeaGreen,
    mint: Palette.mintLeaf,
    border: Palette.border,
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    sans: 'system-ui',
    serif: 'Georgia',
    rounded: 'ui-rounded',
    mono: 'ui-monospace',
  },
  default: {
    sans: 'sans-serif',
    serif: 'serif',
    rounded: 'sans-serif',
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
