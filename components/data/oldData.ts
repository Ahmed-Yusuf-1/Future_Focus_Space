import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SQLiteDatabase } from 'expo-sqlite';
import { addDays, isDateKey } from './dates';
import { insert, inTransaction, type Row } from './schema';

/**
 * Takes over what versions up to 1.0.4 saved: a few long texts in AsyncStorage,
 * shared by everybody on the phone. The version after that kept them apart by
 * moving them into "drawers" with the owner's id.
 */

export const OLD_OWNER_KEY = 'accountData.owner';
const drawer = (person: string, key: string) =>
  `accountData.saved:${person}:${key}`;

const DECKS = '@focus_space_spaced_repetition_blocks_v1';
const EVENTS = 'calendar.events.v1';
const QUIZZES = 'activeRecallStudyMaterialsCacheV1';
const WEAKNESSES = 'activeRecallWeaknessesCacheV1';
const MINUTES = 'pomodoroTotalMinutes';

/** These were kept for each person from the start. */
const personalKeys = (person: string) => ({
  usage: `appUsageSecondsByDay:${person}`,
  streak: `launchStreak:${person}`,
  lastDay: `lastLaunchDate:${person}`,
});

export const OLD_KEYS = [
  DECKS,
  EVENTS,
  QUIZZES,
  WEAKNESSES,
  MINUTES,
  // Not taken over: worked out again, or only good until the app is closed.
  '@focus_space_review_horizon_histogram_v1',
  'pomodoroTimerState',
  'activeSessionId',
  'userRole',
  'pauseTimeStamp',
] as const;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const records = (value: unknown) =>
  (Array.isArray(value) ? value : []).filter(isRecord);
const number = (value: unknown, otherwise = 0) =>
  typeof value === 'number' && Number.isFinite(value) ? value : otherwise;
const text = (value: unknown) => (typeof value === 'string' ? value : null);
/** Older versions saved some times as text. */
const time = (value: unknown) => {
  const ms = typeof value === 'string' ? Date.parse(value) : number(value, NaN);
  return Number.isFinite(ms) ? Math.round(ms) : null;
};
/** Ids begin with the time at which they were made. */
const madeAt = (id: string, position: number) =>
  Number(/^(\d{12,})-/.exec(id)?.[1]) || position;
const newId = (position: number) => `old-${Date.now()}-${position}`;

export function readOldDecks(saved: unknown): { decks: Row[]; cards: Row[] } {
  const decks: Row[] = [];
  const cards: Row[] = [];
  for (const deck of records(saved)) {
    const deckId = String(deck.id || newId(decks.length));
    decks.push({
      id: deckId,
      name: String(deck.name || 'Untitled Block').trim(),
      created_at: madeAt(deckId, decks.length),
    });
    for (const card of records(deck.cards)) {
      const id = String(card.id || newId(cards.length));
      cards.push({
        id,
        deck_id: deckId,
        question: String(card.question ?? ''),
        answer: String(card.answer ?? ''),
        created_at: madeAt(id, cards.length),
        due: time(card.due) ?? Date.now(),
        stability: number(card.stability),
        difficulty: number(card.difficulty),
        elapsed_days: number(card.elapsed_days),
        scheduled_days: number(card.scheduled_days),
        reps: number(card.reps),
        lapses: number(card.lapses),
        state: [0, 1, 2, 3].includes(Number(card.state))
          ? Number(card.state)
          : 0,
        learning_steps: number(card.learning_steps),
        last_review: time(card.last_review),
        last_rating: number(card.last_rating) || null,
      });
    }
  }
  return { decks, cards };
}

const readOldEvents = (saved: unknown): Row[] =>
  records(saved).flatMap((event) => {
    const { id, title, dateKey, time: at, technique } = event;
    const isWhole = [id, title, dateKey, at, technique].every(
      (value) => typeof value === 'string',
    );
    if (!isWhole) return [];
    return [
      {
        id: String(id),
        title: String(title),
        date_key: String(dateKey),
        time: String(at),
        duration_minutes: number(event.durationMinutes),
        technique: String(technique),
        technique_summary: text(event.techniqueSummary),
        notes: text(event.notes),
      },
    ];
  });

function readOldTopics(quizzes: unknown, weaknesses: unknown): Row[] {
  const made = isRecord(quizzes) ? quizzes : {};
  const hard = isRecord(weaknesses) ? weaknesses : {};
  const topics = new Set([...Object.keys(made), ...Object.keys(hard)]);
  return [...topics].map((topic) => {
    const quiz = isRecord(made[topic]) ? made[topic] : {};
    const names = isRecord(hard[topic]) ? hard[topic] : {};
    return {
      topic,
      summary: text(quiz.summary),
      quiz: Array.isArray(quiz.quiz) ? JSON.stringify(quiz.quiz) : null,
      weaknesses: Array.isArray(names.weaknesses)
        ? JSON.stringify(names.weaknesses)
        : null,
      updated_at: Math.max(number(quiz.updatedAt), number(names.updatedAt)),
    };
  });
}

/** The days on which the app was opened, and for how long. */
export function readOldDays(
  usage: unknown,
  streak: number,
  lastDay: string | null,
): Row[] {
  const days = new Map<string, number>();
  if (isRecord(usage))
    for (const [day, seconds] of Object.entries(usage))
      if (isDateKey(day) && Number(seconds) > 0)
        days.set(day, Math.round(Number(seconds)));
  // A streak was only a number and its last day.
  if (lastDay !== null && isDateKey(lastDay))
    for (let back = 0; back < Math.min(streak, 10_000); back += 1) {
      const day = addDays(lastDay, -back);
      if (!days.has(day)) days.set(day, 0);
    }
  return [...days].map(([date_key, seconds]) => ({ date_key, seconds }));
}

type OldTexts = {
  texts: Map<string, string>;
  /** Android cannot read an entry of more than 2 MB, only write it. */
  tooLarge: string[];
};

async function readOldTexts(person: string): Promise<OldTexts> {
  const texts = new Map<string, string>();
  const tooLarge: string[] = [];
  const get = async (key: string) => {
    try {
      return await AsyncStorage.getItem(key);
    } catch (error) {
      // Anything else may work next time, so nothing is taken over now.
      if (!/too big|too large|CursorWindow/i.test(String(error))) throw error;
      console.warn('Too large to take over', key);
      tooLarge.push(key);
      return null;
    }
  };

  const owner = await get(OLD_OWNER_KEY);
  const plain = await Promise.all(OLD_KEYS.map(get));
  // Data from before owners were noted belongs to whoever is here now.
  if (owner === null && plain.some((value) => value !== null))
    await AsyncStorage.setItem(OLD_OWNER_KEY, person);
  const isTheirs = owner === null || owner === person;

  for (const [i, key] of OLD_KEYS.entries()) {
    const value =
      (isTheirs ? plain[i] : null) ?? (await get(drawer(person, key)));
    if (value !== null) texts.set(key, value);
  }
  for (const [name, key] of Object.entries(personalKeys(person))) {
    const value = await get(key);
    if (value !== null) texts.set(name, value);
  }
  return { texts, tooLarge };
}

async function forgetOldTexts(
  person: string,
  except: string[] = [],
): Promise<void> {
  const owner = await AsyncStorage.getItem(OLD_OWNER_KEY);
  const keys = [
    ...(owner === person ? OLD_KEYS : []),
    ...OLD_KEYS.map((key) => drawer(person, key)),
    ...Object.values(personalKeys(person)),
  ];
  await AsyncStorage.multiRemove(keys.filter((key) => !except.includes(key)));
}

/** Says how far this got, because the app can be closed at any moment. */
const PROGRESS = 'oldData';
const TOO_LARGE = 'oldDataTooLarge';

const savedIn = async (db: SQLiteDatabase, key: string) =>
  (
    await db.getFirstAsync<{ value: string }>(
      'SELECT value FROM saved WHERE key = ?',
      key,
    )
  )?.value;

export async function takeOverOldData(
  db: SQLiteDatabase,
  person: string,
): Promise<void> {
  const progress = await savedIn(db, PROGRESS);
  if (progress === 'done') return;

  if (progress === undefined) {
    const { texts, tooLarge } = await readOldTexts(person);
    const saved: Row[] = [
      { key: PROGRESS, value: 'copied' },
      { key: TOO_LARGE, value: JSON.stringify(tooLarge) },
    ];
    const parse = (key: string): unknown => {
      const value = texts.get(key);
      if (value === undefined) return null;
      try {
        return JSON.parse(value);
      } catch {
        // Kept as it is. Somebody may be able to save something from it.
        saved.push({ key: `unreadable:${key}`, value });
        return null;
      }
    };
    const { decks, cards } = readOldDecks(parse(DECKS));
    const events = readOldEvents(parse(EVENTS));
    const topics = readOldTopics(parse(QUIZZES), parse(WEAKNESSES));
    const days = readOldDays(
      parse('usage'),
      Number(texts.get('streak')) || 0,
      texts.get('lastDay') ?? null,
    );
    const minutes = Number(texts.get(MINUTES)) || 0;

    await inTransaction(db, async () => {
      await insert(db, 'decks', decks);
      await insert(db, 'cards', cards);
      await insert(db, 'events', events);
      await insert(db, 'topics', topics);
      await insert(db, 'days', days);
      if (minutes > 0)
        await insert(db, 'focus_sessions', [
          { id: `before-${person}`, ended_at: null, minutes },
        ]);
      await insert(db, 'saved', saved);
    });
  }

  await forgetOldTexts(
    person,
    JSON.parse((await savedIn(db, TOO_LARGE)) ?? '[]') as string[],
  );
  await insert(db, 'saved', [{ key: PROGRESS, value: 'done' }], 'REPLACE');
}

/** For an account that is deleted. */
export const deleteOldDataOf = (person: string) => forgetOldTexts(person);
/** Belongs to one database and is not carried into another. */
export const isAboutOldData = (row: Row) =>
  row.key === PROGRESS || row.key === TOO_LARGE;
