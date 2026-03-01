import AsyncStorage from '@react-native-async-storage/async-storage';

const STREAK_KEY_PREFIX = 'launchStreak';
const LAST_OPEN_DATE_KEY_PREFIX = 'lastLaunchDate';
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function getUserScopedKey(prefix: string, userId?: string | null): string {
  return userId ? `${prefix}:${userId}` : `${prefix}:guest`;
}

function startOfLocalDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function getLocalDateStamp(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getDayDifference(fromDateStamp: string, toDate: Date): number {
  const fromDate = new Date(`${fromDateStamp}T00:00:00`);
  if (Number.isNaN(fromDate.getTime())) {
    return Number.NaN;
  }

  const fromStart = startOfLocalDay(fromDate);
  const toStart = startOfLocalDay(toDate);

  return Math.floor((toStart.getTime() - fromStart.getTime()) / MS_PER_DAY);
}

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

    if (lastOpenDate === todayStamp) {
      return Number.isFinite(currentStreak) && currentStreak > 0 ? currentStreak : 1;
    }

    const dayDifference = lastOpenDate ? getDayDifference(lastOpenDate, today) : Number.NaN;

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
