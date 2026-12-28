import type { SQLiteDatabase } from 'expo-sqlite';

/**
 * How a database gets from one version of the app to the next. A step that was
 * released is never changed: phones that have taken it do not take it again.
 */
const STEPS = [
  `
  CREATE TABLE saved (key TEXT PRIMARY KEY, value TEXT NOT NULL);

  CREATE TABLE decks (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE cards (
    id TEXT PRIMARY KEY,
    deck_id TEXT NOT NULL REFERENCES decks (id) ON DELETE CASCADE,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    due INTEGER NOT NULL,
    stability REAL NOT NULL,
    difficulty REAL NOT NULL,
    elapsed_days REAL NOT NULL,
    scheduled_days REAL NOT NULL,
    reps INTEGER NOT NULL,
    lapses INTEGER NOT NULL,
    state INTEGER NOT NULL,
    learning_steps INTEGER NOT NULL,
    last_review INTEGER,
    last_rating INTEGER
  );
  CREATE INDEX cards_by_due ON cards (deck_id, due);

  CREATE TABLE events (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    date_key TEXT NOT NULL,
    time TEXT NOT NULL,
    duration_minutes REAL NOT NULL,
    technique TEXT NOT NULL,
    technique_summary TEXT,
    notes TEXT
  );
  CREATE INDEX events_by_day ON events (date_key, time);

  CREATE TABLE topics (
    topic TEXT PRIMARY KEY,
    summary TEXT,
    quiz TEXT,
    weaknesses TEXT,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE focus_sessions (
    id TEXT PRIMARY KEY,
    ended_at INTEGER,
    minutes REAL NOT NULL
  );

  CREATE TABLE days (date_key TEXT PRIMARY KEY, seconds INTEGER NOT NULL);
  `,
];

/** In an order in which every row finds what it belongs to. */
export const TABLES = [
  'saved',
  'decks',
  'cards',
  'events',
  'topics',
  'focus_sessions',
  'days',
] as const;
export type Table = (typeof TABLES)[number];
export type Row = Record<string, string | number | null>;

/** All of it happens, or nothing. Also when the app is closed in between. */
export async function inTransaction<T>(
  db: SQLiteDatabase,
  task: () => Promise<T>,
): Promise<T> {
  await db.execAsync('BEGIN IMMEDIATE');
  try {
    const result = await task();
    await db.execAsync('COMMIT');
    return result;
  } catch (error) {
    await db.execAsync('ROLLBACK').catch(() => {});
    throw error;
  }
}

export async function bringUpToDate(db: SQLiteDatabase): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>(
    'PRAGMA user_version',
  );
  for (let step = row?.user_version ?? 0; step < STEPS.length; step += 1) {
    await inTransaction(db, async () => {
      await db.execAsync(STEPS[step]);
      await db.execAsync(`PRAGMA user_version = ${step + 1}`);
    });
  }
}

/** Adds rows in one go. Those that are there already stay, or are replaced. */
export async function insert(
  db: SQLiteDatabase,
  table: Table,
  rows: Row[],
  whenThere: 'IGNORE' | 'REPLACE' = 'IGNORE',
): Promise<void> {
  if (rows.length === 0) return;
  const columns = Object.keys(rows[0]);
  await db.runAsync(
    `INSERT OR ${whenThere} INTO ${table} (${columns.join(', ')})
     SELECT ${columns.map((name) => `value ->> '${name}'`).join(', ')}
     FROM json_each(?)`,
    JSON.stringify(rows),
  );
}
