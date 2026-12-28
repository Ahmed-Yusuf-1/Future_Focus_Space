import {
  fsrs,
  generatorParameters,
  Rating,
  State,
  type Card as FsrsCard,
  type Grade,
} from 'ts-fsrs';
import type { Card } from './data/decks';

/**
 * When a flashcard comes back, worked out by FSRS (Free Spaced Repetition
 * Scheduler). A new card, or one that was forgotten, comes back within minutes.
 * After that it is days, more each time.
 */
export { Rating, type Grade };

const scheduler = fsrs(
  generatorParameters({
    // Cards that were made together do not all come back on the same day.
    enable_fuzz: true,
    request_retention: 0.9,
  }),
);

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
/** A day of studying ends at four in the morning, not at midnight. */
const DAY_STARTS = 4 * 60 * MINUTE;

/**
 * The scheduler counts days in UTC. Moved like this, a new day begins for it
 * when it does for the person. Otherwise an evening in New York and the next
 * morning would be the same day.
 */
const toStudyTime = (time: number) =>
  time - new Date(time).getTimezoneOffset() * MINUTE - DAY_STARTS;
/** The number of the day this moment belongs to. */
export const studyDay = (time: number) => Math.floor(toStudyTime(time) / DAY);

/** When the day begins that is so many days after this moment. */
function startOfDay(time: number, daysLater: number): number {
  const day = new Date(time - DAY_STARTS);
  day.setDate(day.getDate() + daysLater);
  day.setHours(4, 0, 0, 0);
  return day.getTime();
}

/** When the next day of studying begins. */
export const tomorrow = (now: number) => startOfDay(now, 1);

const isKnown = (card: Card) => card.state === State.Review;
/** New or forgotten, and still coming back within minutes. */
export const isLearning = (card: Card) =>
  card.state === State.Learning || card.state === State.Relearning;

/** What becomes of a card, for each of the four answers. */
export type Outcomes = Record<Grade, Card>;

/**
 * The outcomes hold for as long as the card is on the screen. What is shown
 * and what is saved are the same object, so they cannot differ.
 */
export function outcomesOf(card: Card, now: number): Outcomes {
  const { learning_steps, stability, difficulty, reps, lapses, state } = card;
  const known: FsrsCard = {
    due: new Date(toStudyTime(card.due)),
    last_review:
      card.last_review === null
        ? undefined
        : new Date(toStudyTime(card.last_review)),
    elapsed_days: card.elapsed_days,
    scheduled_days: card.scheduled_days,
    ...{ learning_steps, stability, difficulty, reps, lapses, state },
  };
  const all = scheduler.repeat(known, new Date(toStudyTime(now)));

  const outcome = (grade: Grade): Card => {
    const next = all[grade].card;
    const waits = next.due.getTime() - toStudyTime(now);
    return {
      ...card,
      // Ready when the day begins, not at the hour of the last review.
      due:
        next.scheduled_days > 0
          ? startOfDay(now, next.scheduled_days)
          : now + waits,
      stability: next.stability,
      difficulty: next.difficulty,
      elapsed_days: next.elapsed_days,
      scheduled_days: next.scheduled_days,
      reps: next.reps,
      lapses: next.lapses,
      state: next.state,
      learning_steps: next.learning_steps,
      last_review: now,
      last_rating: grade,
    };
  };
  return {
    [Rating.Again]: outcome(Rating.Again),
    [Rating.Hard]: outcome(Rating.Hard),
    [Rating.Good]: outcome(Rating.Good),
    [Rating.Easy]: outcome(Rating.Easy),
  };
}

const count = (number: number, unit: string) =>
  `${number} ${unit}${number === 1 ? '' : 's'}`;

/** How long a card waits, short enough for a button. */
export function waitOf(card: Card, now: number): string {
  if (!isKnown(card) || card.scheduled_days < 1) {
    const minutes = Math.max(1, Math.round((card.due - now) / MINUTE));
    return minutes < 60 ? `${minutes} min` : `${Math.round(minutes / 60)} h`;
  }
  return daysInWords(card.scheduled_days);
}

export function daysInWords(days: number): string {
  if (days < 60) return count(days, 'day');
  if (days < 365) return count(Math.round(days / 30.4), 'month');
  return count(Math.round((days / 365) * 10) / 10, 'year');
}

/** When something is due, in a sentence: "comes back tomorrow". */
export function whenDue(due: number, now: number): string {
  if (due <= now) return 'now';
  const days = studyDay(due) - studyDay(now);
  if (days === 1) return 'tomorrow';
  if (days > 1) return `in ${daysInWords(days)}`;
  const minutes = Math.ceil((due - now) / MINUTE);
  return minutes < 60
    ? `in ${count(minutes, 'minute')}`
    : `in ${count(Math.round(minutes / 60), 'hour')}`;
}
