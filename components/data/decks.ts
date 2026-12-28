import { State } from 'ts-fsrs';
import type { Rating } from '../fsrsService';
import { change, read } from './database';
import { newId } from './newId';

/** Flashcards in decks. The app calls a deck a "block". */

/** The numbers come from the FSRS algorithm, see fsrsService.ts. */
export type Card = {
  id: string;
  question: string;
  answer: string;
  /** When it should be reviewed next, in milliseconds. */
  due: number;
  /** Days until the chance of remembering it falls to 90%. */
  stability: number;
  difficulty: number;
  elapsed_days: number;
  scheduled_days: number;
  reps: number;
  lapses: number;
  /** New, learning, review or learning again. */
  state: number;
  learning_steps: number;
  last_review: number | null;
  last_rating: Rating | null;
};

const CARD = `id, question, answer, due, stability, difficulty, elapsed_days,
  scheduled_days, reps, lapses, state, learning_steps, last_review, last_rating`;

export type Deck = {
  id: string;
  name: string;
  cardCount: number;
  /** How many should be reviewed now. */
  dueCount: number;
  /** When the next one is due, or null without any cards. */
  nextDue: number | null;
};

const DECK = `SELECT id, name,
    (SELECT count(*) FROM cards WHERE deck_id = decks.id) AS cardCount,
    (SELECT count(*) FROM cards WHERE deck_id = decks.id AND due <= ?)
      AS dueCount,
    (SELECT min(due) FROM cards WHERE deck_id = decks.id) AS nextDue
  FROM decks`;

/** How many cards somebody knows, so that they come back after days. */
export const countLearned = () =>
  read(async (db) => {
    const row = await db.getFirstAsync<{ learned: number }>(
      'SELECT count(*) AS learned FROM cards WHERE state = ?',
      State.Review,
    );
    return row?.learned ?? 0;
  });

export const readDecks = () =>
  read((db) =>
    db.getAllAsync<Deck>(`${DECK} ORDER BY created_at, rowid`, Date.now()),
  );

/** Null when it does not exist any more. */
export const readDeck = (id: string) =>
  read((db) => db.getFirstAsync<Deck>(`${DECK} WHERE id = ?`, Date.now(), id));

export const addDeck = (name: string) =>
  change(async (db) => {
    const id = newId();
    await db.runAsync(
      'INSERT INTO decks (id, name, created_at) VALUES (?, ?, ?)',
      id,
      name.trim(),
      Date.now(),
    );
    return id;
  });

export const renameDeck = (id: string, name: string) =>
  change(async (db) => {
    await db.runAsync(
      'UPDATE decks SET name = ? WHERE id = ?',
      name.trim(),
      id,
    );
  });

/** Its cards go with it. */
export const deleteDeck = (id: string) =>
  change(async (db) => {
    await db.runAsync('DELETE FROM decks WHERE id = ?', id);
  });

/**
 * The cards for one sitting, the longest waiting first: from one deck, or from
 * all of them. `until` also takes in those that are due a little later.
 */
export const readDueCards = (deckId: string | null, until = Date.now()) =>
  read((db) =>
    db.getAllAsync<Card>(
      `SELECT ${CARD} FROM cards
       WHERE due <= ? AND (? IS NULL OR deck_id = ?) ORDER BY due, rowid`,
      until,
      deckId,
      deckId,
    ),
  );

/** How many cards wait in all decks together. */
export const countDueCards = () =>
  read(async (db) => {
    const row = await db.getFirstAsync<{ count: number }>(
      'SELECT count(*) AS count FROM cards WHERE due <= ?',
      Date.now(),
    );
    return row?.count ?? 0;
  });

/** The cards of a deck, the newest first. */
export const readCards = (
  deckId: string,
  { search, limit }: { search: string; limit: number },
) =>
  read((db) => {
    // Signs with a meaning in a search are looked for like any other.
    const wanted = `%${search.trim().replace(/[\\%_]/g, '\\$&')}%`;
    return db.getAllAsync<Card>(
      `SELECT ${CARD} FROM cards
       WHERE deck_id = ?
         AND (question LIKE ? ESCAPE '\\' OR answer LIKE ? ESCAPE '\\')
       ORDER BY created_at DESC, rowid DESC LIMIT ?`,
      deckId,
      wanted,
      wanted,
      limit,
    );
  });

export const addCard = (deckId: string, question: string, answer: string) =>
  change(async (db) => {
    const now = Date.now();
    await db.runAsync(
      `INSERT INTO cards (deck_id, created_at, ${CARD})
       VALUES (?, ?, ?, ?, ?, ?, 0, 0, 0, 0, 0, 0, 0, 0, NULL, NULL)`,
      deckId,
      now,
      newId(),
      question.trim(),
      answer.trim(),
      now,
    );
  });

/**
 * Puts questions from elsewhere into the deck with this name, which is made if
 * there is none. Those that are there already are left out. Returns its id.
 */
export const keepAsCards = (
  name: string,
  cards: { question: string; answer: string }[],
  due: number,
) =>
  change(async (db) => {
    const now = Date.now();
    const known = await db.getFirstAsync<{ id: string }>(
      'SELECT id FROM decks WHERE lower(name) = lower(?) ORDER BY created_at',
      name.trim(),
    );
    const deckId = known?.id ?? newId();
    if (!known)
      await db.runAsync(
        'INSERT INTO decks (id, name, created_at) VALUES (?, ?, ?)',
        deckId,
        name.trim(),
        now,
      );
    for (const { question, answer } of cards)
      await db.runAsync(
        `INSERT INTO cards (deck_id, created_at, ${CARD})
         SELECT ?, ?, ?, ?, ?, ?, 0, 0, 0, 0, 0, 0, 0, 0, NULL, NULL
         WHERE NOT EXISTS (
           SELECT 1 FROM cards WHERE deck_id = ? AND question = ?)`,
        deckId,
        now,
        newId(),
        question.trim(),
        answer.trim(),
        due,
        deckId,
        question.trim(),
      );
    return deckId;
  });

/** What was learned about it stays. */
export const editCard = (id: string, question: string, answer: string) =>
  change(async (db) => {
    await db.runAsync(
      'UPDATE cards SET question = ?, answer = ? WHERE id = ?',
      question.trim(),
      answer.trim(),
      id,
    );
  });

export const deleteCard = (id: string) =>
  change(async (db) => {
    await db.runAsync('DELETE FROM cards WHERE id = ?', id);
  });

/**
 * Saves when a card comes back, or takes that back with the card as it was
 * before. Never its text, which may have been changed in the meantime.
 */
export const saveReview = (card: Card) =>
  change(async (db) => {
    await db.runAsync(
      `UPDATE cards SET due = ?, stability = ?, difficulty = ?,
         elapsed_days = ?, scheduled_days = ?, reps = ?, lapses = ?, state = ?,
         learning_steps = ?, last_review = ?, last_rating = ? WHERE id = ?`,
      card.due,
      card.stability,
      card.difficulty,
      card.elapsed_days,
      card.scheduled_days,
      card.reps,
      card.lapses,
      card.state,
      card.learning_steps,
      card.last_review,
      card.last_rating,
      card.id,
    );
  });
