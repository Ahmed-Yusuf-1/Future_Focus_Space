import AsyncStorage from '@react-native-async-storage/async-storage';

export type PomodoroDefaultDuration = 25 | 50;

const DEFAULT_POMODORO_DURATION_KEY = 'defaultPomodoroDuration';
const FALLBACK_DURATION: PomodoroDefaultDuration = 25;

function normalizeDuration(value: number): PomodoroDefaultDuration {
  return value === 50 ? 50 : 25;
}

export async function getDefaultPomodoroDuration(): Promise<PomodoroDefaultDuration> {
  try {
    const stored = await AsyncStorage.getItem(DEFAULT_POMODORO_DURATION_KEY);
    const parsed = stored ? Number(stored) : FALLBACK_DURATION;
    return normalizeDuration(parsed);
  } catch {
    return FALLBACK_DURATION;
  }
}

export async function setDefaultPomodoroDuration(duration: number): Promise<PomodoroDefaultDuration> {
  const normalized = normalizeDuration(duration);
  await AsyncStorage.setItem(DEFAULT_POMODORO_DURATION_KEY, String(normalized));
  return normalized;
}
