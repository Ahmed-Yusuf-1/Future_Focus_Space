/**
 * autoStartSettings.ts
 *
 * Manages the user's "auto-start" preferences for Pomodoro sessions and breaks.
 * Preferences are persisted to AsyncStorage and cached in-memory for fast reads.
 * A pub/sub listener system allows UI components to react to changes immediately.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

// AsyncStorage keys for each preference
const AUTO_START_SESSION_KEY = 'autoStartSessionEnabled';
const AUTO_START_BREAK_KEY = 'autoStartBreakEnabled';

// In-memory caches so repeated reads don't hit AsyncStorage
let autoStartSessionCache: boolean | null = null;
let autoStartBreakCache: boolean | null = null;

// Subscriber sets – each listener is called when the corresponding setting changes
const sessionListeners = new Set<(enabled: boolean) => void>();
const breakListeners = new Set<(enabled: boolean) => void>();

/** Notify all session-auto-start subscribers of a value change. */
function notifySessionListeners(enabled: boolean) {
  sessionListeners.forEach(listener => listener(enabled));
}

/** Notify all break-auto-start subscribers of a value change. */
function notifyBreakListeners(enabled: boolean) {
  breakListeners.forEach(listener => listener(enabled));
}

/** Returns whether sessions should auto-start (defaults to true). */
export async function getAutoStartSessionEnabled(): Promise<boolean> {
  if (autoStartSessionCache !== null) {
    return autoStartSessionCache;
  }

  const value = await AsyncStorage.getItem(AUTO_START_SESSION_KEY);
  autoStartSessionCache = value === null ? true : value === 'true';
  return autoStartSessionCache;
}

/** Persists the session auto-start preference and notifies listeners. */
export async function setAutoStartSessionEnabled(enabled: boolean): Promise<void> {
  autoStartSessionCache = enabled;
  await AsyncStorage.setItem(AUTO_START_SESSION_KEY, String(enabled));
  notifySessionListeners(enabled);
}

/** Returns whether breaks should auto-start (defaults to true). */
export async function getAutoStartBreakEnabled(): Promise<boolean> {
  if (autoStartBreakCache !== null) {
    return autoStartBreakCache;
  }

  const value = await AsyncStorage.getItem(AUTO_START_BREAK_KEY);
  autoStartBreakCache = value === null ? true : value === 'true';
  return autoStartBreakCache;
}

/** Persists the break auto-start preference and notifies listeners. */
export async function setAutoStartBreakEnabled(enabled: boolean): Promise<void> {
  autoStartBreakCache = enabled;
  await AsyncStorage.setItem(AUTO_START_BREAK_KEY, String(enabled));
  notifyBreakListeners(enabled);
}

/** Subscribe to session auto-start changes. Returns an unsubscribe function. */
export function subscribeAutoStartSessionEnabled(listener: (enabled: boolean) => void): () => void {
  sessionListeners.add(listener);
  return () => {
    sessionListeners.delete(listener);
  };
}

/** Subscribe to break auto-start changes. Returns an unsubscribe function. */
export function subscribeAutoStartBreakEnabled(listener: (enabled: boolean) => void): () => void {
  breakListeners.add(listener);
  return () => {
    breakListeners.delete(listener);
  };
}
