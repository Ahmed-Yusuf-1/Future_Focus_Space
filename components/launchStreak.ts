/**
 * launchStreak.ts
 *
 * Tracks daily app-launch streaks on a per-user basis using AsyncStorage.
 * A streak increments when the user opens the app on consecutive calendar days
 * and resets to 1 when a day is skipped. All date comparisons use local time.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

const STREAK_KEY_PREFIX = 'launchStreak';
const LAST_OPEN_DATE_KEY_PREFIX = 'lastLaunchDate';
const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Builds a user-scoped AsyncStorage key (falls back to "guest" scope). */
function getUserScopedKey(prefix: string, userId?: string | null): string {
  return userId ? `${prefix}:${userId}` : `${prefix}:guest`;
}

/** Strips time components, returning midnight of the given date in local time. */
function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Returns a YYYY-MM-DD string in local time for storage/comparisons. */
function getLocalDateStamp(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Calculates the number of whole calendar days between a stored date stamp and a live Date. */
function getDayDifference(fromDateStamp: string, toDate: Date): number {
  const fromDate = new Date(`${fromDateStamp}T00:00:00`);
  if (Number.isNaN(fromDate.getTime())) {
    return Number.NaN;
  }

  const fromStart = startOfLocalDay(fromDate);
  const toStart = startOfLocalDay(toDate);

  return Math.floor((toStart.getTime() - fromStart.getTime()) / MS_PER_DAY);
}

/**
 * Records a daily launch for the given user and returns the updated streak count.
 * - Same-day re-launches return the current streak unchanged.
 * - Consecutive-day launches increment the streak by 1.
 * - Any gap > 1 day resets the streak to 1.
 */
export async function recordDailyLaunch(userId?: string | null): Promise<number> {
  const streakKey = getUserScopedKey(STREAK_KEY_PREFIX, userId);
  const lastOpenKey = getUserScopedKey(LAST_OPEN_DATE_KEY_PREFIX, userId);
  const today = new Date();
  const todayStamp = getLocalDateStamp(today);

  try {
    const [storedStreak, lastOpenDate] = await Promise.all([
      AsyncStorage.getItem(streakKey),
      AsyncStorage.getItem(lastOpenKey),
    ]);

    const currentStreak = storedStreak ? Number(storedStreak) : 0;

    // Already opened today – return existing streak
    if (lastOpenDate === todayStamp) {
      return Number.isFinite(currentStreak) && currentStreak > 0 ? currentStreak : 1;
    }

    const dayDifference = lastOpenDate ? getDayDifference(lastOpenDate, today) : Number.NaN;

    // Increment if exactly 1 day passed; otherwise reset to 1
    const nextStreak =
      dayDifference === 1
        ? Math.max(1, currentStreak + 1)
        : 1;

    await Promise.all([
      AsyncStorage.setItem(streakKey, String(nextStreak)),
      AsyncStorage.setItem(lastOpenKey, todayStamp),
    ]);

    return nextStreak;
  } catch {
    return 0;
  }
}

/** Reads the current streak count for a user without modifying it. */
export async function getLaunchStreak(userId?: string | null): Promise<number> {
  const streakKey = getUserScopedKey(STREAK_KEY_PREFIX, userId);

  try {
    const value = await AsyncStorage.getItem(streakKey);
    const parsed = value ? Number(value) : 0;
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  } catch {
    return 0;
  }
}
