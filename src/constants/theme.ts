import { Platform } from 'react-native';

/** Brand colour of the launch screen and app icon background. */
export const BRAND_BACKGROUND = '#0B1220';

export const Colors = {
  light: {
    background: '#F4F6FA',
    surface: '#FFFFFF',
    surfaceMuted: '#EBEFF5',
    border: '#D8DEE8',
    text: '#0B1220',
    textSecondary: '#4F5A6E',
    textTertiary: '#687183',
    primary: '#2458D6',
    primaryPressed: '#1C47B3',
    link: '#2458D6',
    onPrimary: '#FFFFFF',
    danger: '#C42B2B',
    success: '#16803C',
    /** Background of the 3D view: light enough for comfort, dark enough for white hydrogens. */
    viewer: '#D9DFE8',
    highlight: '#F59E0B',
    scrim: 'rgba(11, 18, 32, 0.45)',
  },
  dark: {
    background: '#080C14',
    surface: '#121826',
    surfaceMuted: '#1B2333',
    border: '#283246',
    text: '#EEF2F8',
    textSecondary: '#A9B3C4',
    textTertiary: '#7C879B',
    primary: '#3D6BE0',
    primaryPressed: '#3159C4',
    link: '#8CAEFF',
    onPrimary: '#FFFFFF',
    danger: '#F87171',
    success: '#4ADE80',
    viewer: '#0B1019',
    highlight: '#FBBF24',
    scrim: 'rgba(0, 0, 0, 0.6)',
  },
} as const;

export type ThemeColors = { [K in keyof typeof Colors.light]: string };

export const Fonts = {
  mono: Platform.select({ ios: 'Menlo', default: 'monospace' }),
};

export const Spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
} as const;

/** Content is centred and capped at this width on tablets and in landscape. */
export const MAX_CONTENT_WIDTH = 640;
