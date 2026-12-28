import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Settings of this phone. They stay when somebody else signs in. The theme is
 * read earlier than these, see ThemeContext.tsx.
 */
export type Settings = {
  notifications: boolean;
  sound: boolean;
  /** Whether focus starts by itself after a break, and the other way round. */
  startFocus: boolean;
  startBreak: boolean;
  focusMinutes: 25 | 50;
  /** Minutes of focus somebody wants to reach each day. 0 is no goal. */
  dailyGoal: 0 | 25 | 50 | 100;
};

const KEYS: Record<keyof Settings, string> = {
  notifications: 'notificationsEnabled',
  sound: 'soundEffectsEnabled',
  startFocus: 'autoStartSessionEnabled',
  startBreak: 'autoStartBreakEnabled',
  focusMinutes: 'defaultPomodoroDuration',
  dailyGoal: 'dailyFocusGoal',
};
export const GOALS = [0, 25, 50, 100] as const;
const names = Object.keys(KEYS) as (keyof Settings)[];

let settings: Settings = {
  notifications: true,
  sound: true,
  startFocus: true,
  startBreak: true,
  focusMinutes: 25,
  dailyGoal: 0,
};

type Listener = (name: keyof Settings) => void;
const listeners = new Set<Listener>();

export function onSettingChange(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function update(change: Partial<Settings>) {
  const before = settings;
  settings = { ...settings, ...change };
  for (const name of names)
    if (before[name] !== settings[name])
      listeners.forEach((listener) => listener(name));
}

let loading: Promise<void> | null = null;

async function load(): Promise<void> {
  const pairs = await AsyncStorage.multiGet(names.map((name) => KEYS[name]));
  const saved = new Map(pairs);
  const isOn = (name: keyof Settings) => saved.get(KEYS[name]) !== 'false';
  update({
    notifications: isOn('notifications'),
    sound: isOn('sound'),
    startFocus: isOn('startFocus'),
    startBreak: isOn('startBreak'),
    focusMinutes: saved.get(KEYS.focusMinutes) === '50' ? 50 : 25,
    dailyGoal:
      GOALS.find((goal) => String(goal) === saved.get(KEYS.dailyGoal)) ?? 0,
  });
}

/** Never fails. When they cannot be read, the usual ones are used for now. */
export async function getSettings(): Promise<Settings> {
  loading ??= load();
  await loading.catch(() => {
    loading = null;
  });
  return settings;
}

/** Applies at once. If it cannot be saved, it goes back and this throws. */
export async function changeSetting<Name extends keyof Settings>(
  name: Name,
  value: Settings[Name],
): Promise<void> {
  await getSettings();
  const before = settings[name];
  update({ [name]: value });
  try {
    await AsyncStorage.setItem(KEYS[name], String(value));
  } catch (error) {
    update({ [name]: before });
    throw error;
  }
}

function subscribe(listener: () => void) {
  void getSettings();
  return onSettingChange(listener);
}

export const useSettings = () =>
  useSyncExternalStore(
    subscribe,
    () => settings,
    () => settings,
  );
