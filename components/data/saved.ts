import { change, read } from './database';

/** Small things a screen wants to find again, such as the running timer. */

export const readSaved = (key: string) =>
  read(async (db) => {
    const row = await db.getFirstAsync<{ value: string }>(
      'SELECT value FROM saved WHERE key = ?',
      key,
    );
    return row?.value ?? null;
  });

/** Several at once are saved together, or not at all. */
export const save = (values: Record<string, string>) =>
  change(async (db) => {
    for (const [key, value] of Object.entries(values))
      await db.runAsync(
        'INSERT OR REPLACE INTO saved (key, value) VALUES (?, ?)',
        key,
        value,
      );
  });

export const forget = (...keys: string[]) =>
  change(async (db) => {
    for (const key of keys)
      await db.runAsync('DELETE FROM saved WHERE key = ?', key);
  });
