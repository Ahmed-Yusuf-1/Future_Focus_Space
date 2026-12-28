import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  deleteDatabaseAsync,
  openDatabaseAsync,
  type SQLiteDatabase,
} from 'expo-sqlite';
import { deleteOldDataOf, isAboutOldData, takeOverOldData } from './oldData';
import {
  bringUpToDate,
  insert,
  inTransaction,
  TABLES,
  type Row,
  type Table,
} from './schema';

/**
 * What people make and do in the app, on this phone. Everybody has a database
 * of their own, so nothing has to be moved or hidden when somebody else signs
 * in, and deleting an account deletes one file.
 *
 * Screens use the modules next to this one, such as decks.ts. If something goes
 * wrong those throw, because "could not be read" must never look like "there is
 * nothing".
 */

export const GUEST = 'guest';

const fileOf = (person: string) =>
  `person-${person.replace(/[^\w-]/g, '_')}.db`;

async function open(person: string): Promise<SQLiteDatabase> {
  const db = await openDatabaseAsync(fileOf(person));
  try {
    await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
    await bringUpToDate(db);
    await takeOverOldData(db, person);
    if (person !== GUEST) await takeGuestData(db, person);
    return db;
  } catch (error) {
    await db.closeAsync().catch(() => {});
    throw error;
  }
}

// ── One after the other ─────────────────────────────────────────────────────

type Storage = { db: SQLiteDatabase | null; last: Promise<unknown> };
const storages = new Map<string, Storage>();
/** Accounts that were deleted. Something that comes late must not revive them. */
const gone = new Set<string>();

/**
 * Runs the tasks of one person one after the other. Otherwise a query could
 * slip into the transaction of another one, and be undone together with it.
 * A task must therefore not wait for a second one of the same person.
 */
function inOrder<T>(
  person: string,
  task: (storage: Storage) => Promise<T>,
): Promise<T> {
  const storage = storages.get(person) ?? { db: null, last: Promise.resolve() };
  storages.set(person, storage);
  const run = storage.last.then(() => task(storage));
  storage.last = run.catch(() => {});
  return run;
}

/** For work that belongs to a certain person, whoever is using the app now. */
export const withDataOf = <T>(
  person: string,
  task: (db: SQLiteDatabase) => Promise<T>,
): Promise<T> =>
  inOrder(person, async (storage) => {
    if (gone.has(person)) throw new Error('This account was deleted');
    // Tried again next time when it does not open.
    storage.db ??= await open(person);
    return task(storage.db);
  });

// ── Who is using the app ────────────────────────────────────────────────────

let current: string | null = null;
export const currentPerson = () => current;

const listeners = new Set<() => void>();
/** For anything that keeps a person's data in memory and must forget it. */
export function onPersonChanged(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const GUEST_GOES_TO_KEY = 'guestDataGoesTo';

/**
 * From here on, everything that is read and saved is theirs. Whatever a guest
 * did becomes part of the account they sign in to.
 */
export async function switchTo(person: string | null): Promise<void> {
  const previous = current;
  if (person === previous) return;
  current = person;
  if (previous !== GUEST || person === null) {
    listeners.forEach((listener) => listener());
    return;
  }
  // Noted first, so that it is finished later if the app is closed now.
  await AsyncStorage.setItem(GUEST_GOES_TO_KEY, person);
  // Not waited for. Whoever reads after this gets the result.
  withDataOf(person, (db) => takeGuestData(db, person)).catch((error) =>
    console.warn('Will take over what the guest did later', error),
  );
}

function mine<T>(task: (db: SQLiteDatabase) => Promise<T>): Promise<T> {
  if (current === null)
    return Promise.reject(new Error('Nobody is using the app'));
  return withDataOf(current, task);
}

/** Reads the data of the person who is using the app. */
export const read = mine;

/** Changes it. If any part fails, nothing changes. */
export const change = <T>(
  task: (db: SQLiteDatabase) => Promise<T>,
): Promise<T> => mine((db) => inTransaction(db, () => task(db)));

// ── Taking over and deleting ────────────────────────────────────────────────

async function takeGuestData(
  db: SQLiteDatabase,
  person: string,
): Promise<void> {
  if ((await AsyncStorage.getItem(GUEST_GOES_TO_KEY)) !== person) return;

  const found = await withDataOf(GUEST, async (guest) => {
    const tables: [Table, Row[]][] = [];
    for (const table of TABLES)
      tables.push([
        table,
        await guest.getAllAsync<Row>(`SELECT * FROM ${table}`),
      ]);
    return tables;
  });
  // Doing this twice changes nothing, because every row keeps its id.
  await inTransaction(db, async () => {
    for (const [table, rows] of found)
      await insert(
        db,
        table,
        rows.filter((row) => !isAboutOldData(row)),
        // The timer that is running in front of them is the one to keep.
        table === 'saved' ? 'REPLACE' : 'IGNORE',
      );
  });
  await deleteFiles(GUEST);
  await AsyncStorage.removeItem(GUEST_GOES_TO_KEY);
}

const deleteFiles = (person: string) =>
  inOrder(person, async (storage) => {
    // Opening also creates it, and deleting needs a file. It is not read, so
    // that this works for a damaged one, too.
    const db = storage.db ?? (await openDatabaseAsync(fileOf(person)));
    storage.db = null;
    await db.closeAsync();
    await deleteDatabaseAsync(fileOf(person));
  });

/** Deletes everything of an account, for good. */
export async function deletePerson(person: string): Promise<void> {
  gone.add(person);
  if (current === person) await switchTo(null);
  await deleteFiles(person);
  await deleteOldDataOf(person);
}
