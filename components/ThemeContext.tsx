/**
 * ThemeContext – Global dark mode provider
 *
 * Provides:
 * - `isDark` boolean for current theme state
 * - `toggleTheme()` to switch between light ↔ dark
 * - `colors` object with every semantic color used across the app
 *
 * It follows the phone until the person picks the other one in Settings. That
 * choice is saved, and picking the phone's own theme again clears it.
 */

import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { THEME_KEY } from './session/savedLaunch';

// ─── Light palette (original organic theme) ─────────────────────
const lightColors = {
  // Core
  dark: '#2C3E50',
  green: '#D4E2D4',
  beige: '#E8DCC4',
  blue: '#D0E1E8',
  charcoal: '#34495E',
  bone: '#F2F0E9',
  white: '#FFFFFF',

  // Backgrounds
  gradientStart: '#F2F0E9',
  gradientEnd: '#EAE6DA',

  // Text
  text: '#2C3E50',
  textSecondary: 'rgba(44, 62, 80, 0.78)',
  textOnDark: '#F2F0E9',

  // Cards / surfaces
  card: 'rgba(255, 255, 255, 0.55)',
  cardBorder: 'rgba(44, 62, 80, 0.08)',
  iconBadge: 'rgba(255, 255, 255, 0.6)',
  iconContainerBg: 'rgba(255, 255, 255, 0.5)',
  inputBg: 'rgba(255, 255, 255, 0.7)',
  inputBorder: 'rgba(44, 62, 80, 0.12)',
  fieldBorder: 'rgba(44, 62, 80, 0.5)',
  placeholder: 'rgba(44, 62, 80, 0.62)',
  tagBorder: 'rgba(44, 62, 80, 0.1)',

  // Switch / toggle (light mode)
  switchTrackOff: 'rgba(44, 62, 80, 0.1)',

  // Error / success
  errorBg: 'rgba(192, 57, 43, 0.08)',
  errorBorder: 'rgba(192, 57, 43, 0.2)',
  errorText: '#922B21',
  successBg: 'rgba(39, 174, 96, 0.08)',
  successBorder: 'rgba(39, 174, 96, 0.2)',
  successText: '#186A3B',

  // Misc
  modalOverlay: 'rgba(0,0,0,0.4)',
  progressBg: 'rgba(44, 62, 80, 0.1)',

  // Hamburger menu
  drawerBg: '#1B2631',
  hamburgerBg: '#f3eed4',
  hamburgerIcon: '#2C3E50',
  hamburgerBorder: '#2C3E50',

  // StatusBar
  statusBar: 'dark-content' as const,
};

// ─── Dark palette ────────────────────────────────────────────────
const darkColors: ThemeColors = {
  // Core – muted, warm-dark versions of the organic palette
  dark: '#E8E2D9',          // Light cream for text (flip of charcoal)
  green: '#2E4A3E',         // Deep mossy green
  beige: '#4A3F32',         // Deep warm brown
  blue: '#2A3E4A',          // Deep slate blue
  charcoal: '#C9BDA8',      // Warm sand (inverted from dark charcoal)
  bone: '#1A1D21',          // Very dark background
  white: '#E8E2D9',

  // Backgrounds – deep, warm dark
  gradientStart: '#1A1D21',
  gradientEnd: '#22262B',

  // Text
  text: '#E8E2D9',
  textSecondary: 'rgba(232, 226, 217, 0.72)',
  textOnDark: '#1A1D21',

  // Cards / surfaces – semi-transparent dark elevated surfaces
  card: 'rgba(42, 46, 52, 0.75)',
  cardBorder: 'rgba(232, 226, 217, 0.08)',
  iconBadge: 'rgba(255, 255, 255, 0.08)',
  iconContainerBg: 'rgba(255, 255, 255, 0.08)',
  inputBg: 'rgba(42, 46, 52, 0.8)',
  inputBorder: 'rgba(232, 226, 217, 0.12)',
  fieldBorder: 'rgba(232, 226, 217, 0.45)',
  placeholder: 'rgba(232, 226, 217, 0.58)',
  tagBorder: 'rgba(232, 226, 217, 0.12)',

  // Switch
  switchTrackOff: 'rgba(232, 226, 217, 0.1)',

  // Error / success
  errorBg: 'rgba(231, 76, 60, 0.12)',
  errorBorder: 'rgba(231, 76, 60, 0.25)',
  errorText: '#F5A59B',
  successBg: 'rgba(46, 204, 113, 0.12)',
  successBorder: 'rgba(46, 204, 113, 0.25)',
  successText: '#7FD8A4',

  // Misc
  modalOverlay: 'rgba(0,0,0,0.6)',
  progressBg: 'rgba(232, 226, 217, 0.1)',

  // Hamburger menu
  drawerBg: '#12151A',
  hamburgerBg: '#2A2E34',
  hamburgerIcon: '#E8E2D9',
  hamburgerBorder: 'rgba(232,226,217,0.2)',

  // StatusBar
  statusBar: 'light-content' as const,
};

export type ThemeColors = Omit<typeof lightColors, 'statusBar'> & {
  statusBar: 'light-content' | 'dark-content';
}

interface ThemeContextValue {
  isDark: boolean;
  toggleTheme: () => void;
  colors: ThemeColors;
}

const ThemeContext = createContext<ThemeContextValue>({
  isDark: false,
  toggleTheme: () => {},
  colors: lightColors,
});

export const useTheme = () => useContext(ThemeContext);

export function ThemeProvider({
  saved,
  children,
}: {
  /** The stored choice: "true" for dark, "false" for light, null for none. */
  saved: string | null;
  children: React.ReactNode;
}) {
  const phoneIsDark = useColorScheme() === 'dark';
  const [choice, setChoice] = useState<boolean | null>(
    saved === 'true' ? true : saved === 'false' ? false : null,
  );
  const isDark = choice ?? phoneIsDark;

  const toggleTheme = useCallback(() => {
    const next = !isDark;
    if (next === phoneIsDark) {
      setChoice(null);
      AsyncStorage.removeItem(THEME_KEY).catch(() => {});
    } else {
      setChoice(next);
      AsyncStorage.setItem(THEME_KEY, String(next)).catch(() => {});
    }
  }, [isDark, phoneIsDark]);

  const value = useMemo(
    () => ({ isDark, toggleTheme, colors: isDark ? darkColors : lightColors }),
    [isDark, toggleTheme],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
