import type { SQLiteDatabase } from 'expo-sqlite';
import { calculateNextReviewState, type Rating } from '../fsrsService';
import { change, read } from './database';
import { newId } from './newId';

/** Flashcards in decks. The app calls a deck a "block". */

export type Deck = { id: string; name: string; cardCount: number };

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

const allDecks = (db: SQLiteDatabase) =>
  db.getAllAsync<Deck>(
    `SELECT id, name,
       (SELECT count(*) FROM cards WHERE deck_id = decks.id) AS cardCount
     FROM decks ORDER BY created_at, rowid`,
  );

export const readDecks = () => read(allDecks);

export const addDeck = (name: string) =>
  change(async (db) => {
    await db.runAsync(
      'INSERT INTO decks (id, name, created_at) VALUES (?, ?, ?)',
      newId(),
      name.trim(),
      Date.now(),
    );
    return allDecks(db);
  });

/** Its cards go with it. */
export const deleteDeck = (id: string) =>
  change(async (db) => {
    await db.runAsync('DELETE FROM decks WHERE id = ?', id);
    return allDecks(db);
  });

/** The cards to review now, the longest waiting first. */
export const readDueCards = (deckId: string) =>
  read(async (db) => {
    const deck = await db.getFirstAsync<{ name: string }>(
      'SELECT name FROM decks WHERE id = ?',
      deckId,
    );
    if (!deck) return null;
    const cards = await db.getAllAsync<Card>(
      `SELECT ${CARD} FROM cards WHERE deck_id = ? AND due <= ?
       ORDER BY due, rowid`,
      deckId,
      Date.now(),
    );
    return { name: deck.name, cards };
  });

/** How many cards wait in all decks together. */
export const countDueCards = () =>
  read(async (db) => {
    const row = await db.getFirstAsync<{ count: number }>(
      'SELECT count(*) AS count FROM cards WHERE due <= ?',
      Date.now(),
    );
    return row?.count ?? 0;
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

/** Works out when the card comes back, from how well it was remembered. */
export const reviewCard = (cardId: string, rating: Rating) =>
  change(async (db) => {
    const card = await db.getFirstAsync<Card>(
      `SELECT ${CARD} FROM cards WHERE id = ?`,
      cardId,
    );
    // Deleted in the meantime.
    if (!card) return;
    const next = calculateNextReviewState(card, rating);
    await db.runAsync(
      `UPDATE cards SET due = ?, stability = ?, difficulty = ?,
         elapsed_days = ?, scheduled_days = ?, reps = ?, lapses = ?, state = ?,
         learning_steps = ?, last_review = ?, last_rating = ? WHERE id = ?`,
      next.due,
      next.stability,
      next.difficulty,
      next.elapsed_days,
      next.scheduled_days,
      next.reps,
      next.lapses,
      next.state,
      next.learning_steps,
      next.last_review,
      rating,
      cardId,
    );
  });
