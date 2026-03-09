/**
 * pomodoroSettings.ts
 *
 * Manages the user's default Pomodoro session duration (25 or 50 minutes).
 * The preference is stored in AsyncStorage and normalised to one of the two
 * accepted values to guard against invalid data.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

export type PomodoroDefaultDuration = 25 | 50;

const DEFAULT_POMODORO_DURATION_KEY = 'defaultPomodoroDuration';
const FALLBACK_DURATION: PomodoroDefaultDuration = 25;

/** Clamps any numeric input to one of the two valid durations. */
function normalizeDuration(value: number): PomodoroDefaultDuration {
  return value === 50 ? 50 : 25;
}

/** Reads the stored default duration, falling back to 25 min on error. */
export async function getDefaultPomodoroDuration(): Promise<PomodoroDefaultDuration> {
  try {
    const stored = await AsyncStorage.getItem(DEFAULT_POMODORO_DURATION_KEY);
    const parsed = stored ? Number(stored) : FALLBACK_DURATION;
    return normalizeDuration(parsed);
  } catch {
    return FALLBACK_DURATION;
  }
}

/** Persists the given duration (normalised) and returns the stored value. */
export async function setDefaultPomodoroDuration(duration: number): Promise<PomodoroDefaultDuration> {
  const normalized = normalizeDuration(duration);
  await AsyncStorage.setItem(DEFAULT_POMODORO_DURATION_KEY, String(normalized));
  return normalized;
}
