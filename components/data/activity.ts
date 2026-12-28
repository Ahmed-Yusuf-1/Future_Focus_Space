import { change, read, withDataOf } from './database';
import { addDays, dateKeyOf } from './dates';

/** How much someone has studied, and on which days they were here. */

/**
 * Saves the timer together with the sessions that it has finished. In one step,
 * so that a session counts once and only once, whatever happens in between.
 */
export const saveTimer = (
  timer: string | null,
  finished: { id: string; endedAt: number; minutes: number }[],
) =>
  change(async (db) => {
    for (const { id, endedAt, minutes } of finished)
      await db.runAsync(
        'INSERT OR IGNORE INTO focus_sessions (id, ended_at, minutes) VALUES (?, ?, ?)',
        id,
        endedAt,
        minutes,
      );
    if (timer === null)
      await db.runAsync("DELETE FROM saved WHERE key = 'timer'");
    else
      await db.runAsync(
        "INSERT OR REPLACE INTO saved (key, value) VALUES ('timer', ?)",
        timer,
      );
  });

export const readFocusMinutes = () =>
  read(async (db) => {
    const row = await db.getFirstAsync<{ minutes: number }>(
      'SELECT total(minutes) AS minutes FROM focus_sessions',
    );
    return row?.minutes ?? 0;
  });

const addSeconds = (person: string, dateKey: string, seconds: number) =>
  withDataOf(person, (db) =>
    db.runAsync(
      `INSERT INTO days (date_key, seconds) VALUES (?, ?)
       ON CONFLICT (date_key) DO UPDATE SET seconds = seconds + excluded.seconds`,
      dateKey,
      seconds,
    ),
  );

/** Counts today as a day on which this person opened the app. */
export const noteToday = (person: string) =>
  addSeconds(person, dateKeyOf(new Date()), 0);

/** Adds the time between two moments to the days it belongs to. */
export async function addTimeInApp(
  person: string,
  from: number,
  to: number,
): Promise<void> {
  let start = from;
  while (start < to) {
    const day = new Date(start);
    const nextDay = new Date(
      day.getFullYear(),
      day.getMonth(),
      day.getDate() + 1,
    ).getTime();
    const end = Math.min(to, nextDay);
    const seconds = Math.round((end - start) / 1000);
    if (seconds > 0) await addSeconds(person, dateKeyOf(day), seconds);
    start = end;
  }
}

/** Seconds in the app for each day, such as { "2026-12-28": 840 }. */
export const readTimeInApp = () =>
  read(async (db) => {
    const days = await db.getAllAsync<{ date_key: string; seconds: number }>(
      'SELECT date_key, seconds FROM days',
    );
    return Object.fromEntries(days.map((day) => [day.date_key, day.seconds]));
  });

/** Days in a row up to today. Not having been here yet today is no gap. */
export const readStreak = () =>
  read(async (db) => {
    const days = await db.getAllAsync<{ date_key: string }>(
      'SELECT date_key FROM days ORDER BY date_key DESC',
    );
    const wasHere = new Set(days.map((day) => day.date_key));
    const today = dateKeyOf(new Date());
    let day = wasHere.has(today) ? today : addDays(today, -1);
    let streak = 0;
    while (wasHere.has(day)) {
      streak += 1;
      day = addDays(day, -1);
    }
    return streak;
  });
