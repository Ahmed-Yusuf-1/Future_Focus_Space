/**
 * ThemeContext – Global dark mode provider
 *
 * Provides:
 * - `isDark` boolean for current theme state
 * - `toggleTheme()` to switch between light ↔ dark
 * - `colors` object with every semantic color used across the app
 *
 * Persists user preference to AsyncStorage so it survives restarts.
 */

import React, { createContext, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = '@focus_space_dark_mode';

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
  textSecondary: 'rgba(44, 62, 80, 0.6)',
  textOnDark: '#F2F0E9',

  // Cards / surfaces
  card: 'rgba(255, 255, 255, 0.55)',
  cardBorder: 'rgba(44, 62, 80, 0.08)',
  iconBadge: 'rgba(255, 255, 255, 0.6)',
  iconContainerBg: 'rgba(255, 255, 255, 0.5)',
  inputBg: 'rgba(255, 255, 255, 0.7)',
  inputBorder: 'rgba(44, 62, 80, 0.12)',
  placeholder: 'rgba(44, 62, 80, 0.4)',
  tagBorder: 'rgba(44, 62, 80, 0.1)',

  // Switch / toggle (light mode)
  switchTrackOff: 'rgba(44, 62, 80, 0.1)',

  // Error / success
  errorBg: 'rgba(192, 57, 43, 0.08)',
  errorBorder: 'rgba(192, 57, 43, 0.2)',
  errorText: '#922B21',
  successBg: 'rgba(39, 174, 96, 0.08)',
  successBorder: 'rgba(39, 174, 96, 0.2)',
  successText: '#1E8449',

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
  textSecondary: 'rgba(232, 226, 217, 0.6)',
  textOnDark: '#1A1D21',

  // Cards / surfaces – semi-transparent dark elevated surfaces
  card: 'rgba(42, 46, 52, 0.75)',
  cardBorder: 'rgba(232, 226, 217, 0.08)',
  iconBadge: 'rgba(255, 255, 255, 0.08)',
  iconContainerBg: 'rgba(255, 255, 255, 0.08)',
  inputBg: 'rgba(42, 46, 52, 0.8)',
  inputBorder: 'rgba(232, 226, 217, 0.12)',
  placeholder: 'rgba(232, 226, 217, 0.35)',
  tagBorder: 'rgba(232, 226, 217, 0.12)',

  // Switch
  switchTrackOff: 'rgba(232, 226, 217, 0.1)',

  // Error / success
  errorBg: 'rgba(231, 76, 60, 0.12)',
  errorBorder: 'rgba(231, 76, 60, 0.25)',
  errorText: '#E74C3C',
  successBg: 'rgba(46, 204, 113, 0.12)',
  successBorder: 'rgba(46, 204, 113, 0.25)',
  successText: '#2ECC71',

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

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [isDark, setIsDark] = useState(false);
  const [loaded, setLoaded] = useState(false);

  // Hydrate from AsyncStorage on mount
  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem(STORAGE_KEY);
        if (stored === 'true') setIsDark(true);
      } catch {
        // Ignore read errors
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      AsyncStorage.setItem(STORAGE_KEY, String(next)).catch(() => {});
      return next;
    });
  };

  const colors = isDark ? darkColors : lightColors;

  // Don't render until we know the user's preference to avoid flash
  if (!loaded) return null;

  return (
    <ThemeContext.Provider value={{ isDark, toggleTheme, colors }}>
      {children}
    </ThemeContext.Provider>
  );
}
