import AsyncStorage from '@react-native-async-storage/async-storage';

const AUTO_START_SESSION_KEY = 'autoStartSessionEnabled';
const AUTO_START_BREAK_KEY = 'autoStartBreakEnabled';

let autoStartSessionCache: boolean | null = null;
let autoStartBreakCache: boolean | null = null;

const sessionListeners = new Set<(enabled: boolean) => void>();
const breakListeners = new Set<(enabled: boolean) => void>();

function notifySessionListeners(enabled: boolean) {
  sessionListeners.forEach(listener => listener(enabled));
}

function notifyBreakListeners(enabled: boolean) {
  breakListeners.forEach(listener => listener(enabled));
}

export async function getAutoStartSessionEnabled(): Promise<boolean> {
  if (autoStartSessionCache !== null) {
    return autoStartSessionCache;
  }

  const value = await AsyncStorage.getItem(AUTO_START_SESSION_KEY);
  autoStartSessionCache = value === null ? true : value === 'true';
  return autoStartSessionCache;
}

export async function setAutoStartSessionEnabled(enabled: boolean): Promise<void> {
  autoStartSessionCache = enabled;
  await AsyncStorage.setItem(AUTO_START_SESSION_KEY, String(enabled));
  notifySessionListeners(enabled);
}

export async function getAutoStartBreakEnabled(): Promise<boolean> {
  if (autoStartBreakCache !== null) {
    return autoStartBreakCache;
  }

  const value = await AsyncStorage.getItem(AUTO_START_BREAK_KEY);
  autoStartBreakCache = value === null ? true : value === 'true';
  return autoStartBreakCache;
}

export async function setAutoStartBreakEnabled(enabled: boolean): Promise<void> {
  autoStartBreakCache = enabled;
  await AsyncStorage.setItem(AUTO_START_BREAK_KEY, String(enabled));
  notifyBreakListeners(enabled);
}

export function subscribeAutoStartSessionEnabled(listener: (enabled: boolean) => void): () => void {
  sessionListeners.add(listener);
  return () => {
    sessionListeners.delete(listener);
  };
}

export function subscribeAutoStartBreakEnabled(listener: (enabled: boolean) => void): () => void {
  breakListeners.add(listener);
  return () => {
    breakListeners.delete(listener);
  };
}
