import { useCallback, useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const APP_USAGE_SECONDS_KEY_PREFIX = 'appUsageSecondsByDay';
const USAGE_FLUSH_INTERVAL_MS = 30000;
const MAX_TRACKED_DAYS = 200;

const getUserScopedUsageKey = (userId?: string | null) => (
  userId ? `${APP_USAGE_SECONDS_KEY_PREFIX}:${userId}` : `${APP_USAGE_SECONDS_KEY_PREFIX}:guest`
);

const toLocalDateKey = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getNextLocalDayStart = (date: Date) => (
  new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime()
);

const sanitizeUsageMap = (value: unknown): Record<string, number> => {
  if (!value || typeof value !== 'object') {
    return {};
  }

  return Object.entries(value as Record<string, unknown>).reduce<Record<string, number>>((acc, [key, raw]) => {
    const seconds = typeof raw === 'number' ? raw : Number(raw);
    if (!Number.isFinite(seconds) || seconds <= 0) {
      return acc;
    }

    acc[key] = Math.round(seconds);
    return acc;
  }, {});
};

const pruneOldEntries = (usageMap: Record<string, number>) => {
  const keys = Object.keys(usageMap).sort();
  if (keys.length <= MAX_TRACKED_DAYS) {
    return usageMap;
  }

  const nextMap = { ...usageMap };
  const overflowCount = keys.length - MAX_TRACKED_DAYS;
  for (let i = 0; i < overflowCount; i++) {
    delete nextMap[keys[i]];
  }
  return nextMap;
};

export async function getDailyUsageSecondsMap(userId?: string | null): Promise<Record<string, number>> {
  const storageKey = getUserScopedUsageKey(userId);

  try {
    const stored = await AsyncStorage.getItem(storageKey);
    if (!stored) {
      return {};
    }

    const parsed: unknown = JSON.parse(stored);
    return sanitizeUsageMap(parsed);
  } catch {
    return {};
  }
}

async function appendUsageWindow(
  startMs: number,
  endMs: number,
  userId?: string | null,
): Promise<void> {
  if (endMs <= startMs) {
    return;
  }

  const storageKey = getUserScopedUsageKey(userId);
  const usageMap = await getDailyUsageSecondsMap(userId);

  let segmentStartMs = startMs;
  while (segmentStartMs < endMs) {
    const segmentStartDate = new Date(segmentStartMs);
    const segmentEndMs = Math.min(endMs, getNextLocalDayStart(segmentStartDate));
    const elapsedSeconds = Math.floor((segmentEndMs - segmentStartMs) / 1000);

    if (elapsedSeconds > 0) {
      const dateKey = toLocalDateKey(segmentStartDate);
      usageMap[dateKey] = (usageMap[dateKey] ?? 0) + elapsedSeconds;
    }

    segmentStartMs = segmentEndMs;
  }

  const trimmedMap = pruneOldEntries(usageMap);
  await AsyncStorage.setItem(storageKey, JSON.stringify(trimmedMap));
}

export function useDailyUsageTracker(userId?: string | null) {
  const appStateRef = useRef<AppStateStatus>(AppState.currentState);
  const activeWindowStartRef = useRef<number | null>(
    AppState.currentState === 'active' ? Date.now() : null,
  );
  const writeChainRef = useRef<Promise<void>>(Promise.resolve());

  const queueUsageWrite = useCallback((startMs: number, endMs: number) => {
    writeChainRef.current = writeChainRef.current
      .then(() => appendUsageWindow(startMs, endMs, userId))
      .catch(() => {
      });
  }, [userId]);

  const flushActiveUsage = useCallback((nowMs: number) => {
    const activeWindowStart = activeWindowStartRef.current;
    activeWindowStartRef.current = nowMs;

    if (activeWindowStart === null || nowMs <= activeWindowStart) {
      return;
    }

    queueUsageWrite(activeWindowStart, nowMs);
  }, [queueUsageWrite]);

  useEffect(() => {
    activeWindowStartRef.current = AppState.currentState === 'active' ? Date.now() : null;
  }, [userId]);

  useEffect(() => {
    const intervalId = setInterval(() => {
      if (appStateRef.current === 'active') {
        flushActiveUsage(Date.now());
      }
    }, USAGE_FLUSH_INTERVAL_MS);

    const subscription = AppState.addEventListener('change', (nextAppState) => {
      const previousState = appStateRef.current;
      appStateRef.current = nextAppState;

      if (previousState === 'active' && nextAppState.match(/inactive|background/)) {
        flushActiveUsage(Date.now());
        activeWindowStartRef.current = null;
        return;
      }

      if (previousState.match(/inactive|background/) && nextAppState === 'active') {
        activeWindowStartRef.current = Date.now();
      }
    });

    return () => {
      clearInterval(intervalId);

      if (appStateRef.current === 'active') {
        flushActiveUsage(Date.now());
      }

      subscription.remove();
    };
  }, [flushActiveUsage]);
}
