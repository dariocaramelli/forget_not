import { DarkTheme, DefaultTheme, type Theme } from 'expo-router';
import { MD3DarkTheme, MD3LightTheme, type MD3Theme } from 'react-native-paper';

/** Material 3 colour scheme generated from a forest-green seed colour. */
const light = {
  primary: '#386A20',
  onPrimary: '#FFFFFF',
  primaryContainer: '#B7F397',
  onPrimaryContainer: '#042100',
  secondary: '#55624C',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#D9E7CB',
  onSecondaryContainer: '#131F0D',
  tertiary: '#386666',
  onTertiary: '#FFFFFF',
  tertiaryContainer: '#BBEBEB',
  onTertiaryContainer: '#002020',
  error: '#BA1A1A',
  onError: '#FFFFFF',
  errorContainer: '#FFDAD6',
  onErrorContainer: '#410002',
  background: '#FDFDF5',
  onBackground: '#1A1C18',
  surface: '#FDFDF5',
  onSurface: '#1A1C18',
  surfaceVariant: '#E0E4D6',
  onSurfaceVariant: '#43483E',
  outline: '#74796D',
  outlineVariant: '#C4C8BB',
  inverseSurface: '#2F312D',
  inverseOnSurface: '#F1F1EA',
  inversePrimary: '#9CD67D',
};

const dark: typeof light = {
  primary: '#9CD67D',
  onPrimary: '#0C3900',
  primaryContainer: '#20520A',
  onPrimaryContainer: '#B7F397',
  secondary: '#BDCBB0',
  onSecondary: '#283420',
  secondaryContainer: '#3E4A35',
  onSecondaryContainer: '#D9E7CB',
  tertiary: '#A0CFCF',
  onTertiary: '#003737',
  tertiaryContainer: '#1E4E4E',
  onTertiaryContainer: '#BBEBEB',
  error: '#FFB4AB',
  onError: '#690005',
  errorContainer: '#93000A',
  onErrorContainer: '#FFDAD6',
  background: '#1A1C18',
  onBackground: '#E3E3DC',
  surface: '#1A1C18',
  onSurface: '#E3E3DC',
  surfaceVariant: '#43483E',
  onSurfaceVariant: '#C4C8BB',
  outline: '#8E9286',
  outlineVariant: '#43483E',
  inverseSurface: '#E3E3DC',
  inverseOnSurface: '#2F312D',
  inversePrimary: '#386A20',
};

function mix(base: string, tint: string, amount: number): string {
  const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16);
  const rgb = [0, 1, 2].map((i) => Math.round(channel(base, i) * (1 - amount) + channel(tint, i) * amount));
  return `rgb(${rgb.join(', ')})`;
}

function paperTheme(base: MD3Theme, colors: typeof light): MD3Theme {
  return {
    ...base,
    colors: {
      ...base.colors,
      ...colors,
      elevation: {
        level0: 'transparent',
        level1: mix(colors.surface, colors.primary, 0.05),
        level2: mix(colors.surface, colors.primary, 0.08),
        level3: mix(colors.surface, colors.primary, 0.11),
        level4: mix(colors.surface, colors.primary, 0.12),
        level5: mix(colors.surface, colors.primary, 0.14),
      },
    },
  };
}

function navigationTheme(base: Theme, paper: MD3Theme): Theme {
  return {
    ...base,
    colors: {
      ...base.colors,
      primary: paper.colors.primary,
      background: paper.colors.background,
      card: paper.colors.elevation.level2,
      text: paper.colors.onSurface,
      border: paper.colors.outlineVariant,
      notification: paper.colors.error,
    },
  };
}

const lightPaper = paperTheme(MD3LightTheme, light);
const darkPaper = paperTheme(MD3DarkTheme, dark);

export const themes = {
  light: { paper: lightPaper, navigation: navigationTheme(DefaultTheme, lightPaper) },
  dark: { paper: darkPaper, navigation: navigationTheme(DarkTheme, darkPaper) },
};
