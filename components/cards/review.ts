import type { Card } from '../data/decks';
import { isLearning, Rating } from '../fsrsService';

/**
 * One sitting with the flashcards: which card comes next, without the phone.
 * Nothing is changed in place, so undoing is going back to an earlier state.
 */
export type Sitting = {
  /** Everything that still has to be answered, in order. */
  cards: Card[];
  /** Put off by the person. They come after the others. */
  skipped: string[];
  /** The first answer for each card that was seen. */
  answers: { id: string; isRemembered: boolean }[];
};

/**
 * Cards that come back within this time are part of the same sitting. When
 * nothing else is left they are shown early, instead of making people wait.
 */
export const LOOK_AHEAD = 20 * 60_000;

export const begin = (cards: Card[]): Sitting => ({
  cards,
  skipped: [],
  answers: [],
});

/** The card to show now, or null when the sitting is over. */
export function currentOf(
  { cards, skipped }: Sitting,
  now: number,
): Card | null {
  const due = cards.filter((card) => card.due <= now);
  const isWaiting = (card: Card) => !skipped.includes(card.id);
  const pick = (some: Card[]) =>
    // What was forgotten a moment ago has been waiting for its minute.
    some.find(isLearning) ?? some[0];
  const soonest = () =>
    cards.reduce<Card | null>(
      (best, card) => (best && best.due <= card.due ? best : card),
      null,
    );
  return pick(due.filter(isWaiting)) ?? pick(due) ?? soonest();
}

/** After an answer. `next` is what became of the card. */
export function answered(sitting: Sitting, next: Card, now: number): Sitting {
  const { cards, skipped, answers } = sitting;
  const others = cards.filter(({ id }) => id !== next.id);
  const isFirst = !answers.some(({ id }) => id === next.id);
  // One that waits for days is done, also shortly before the next day begins.
  const isBackSoon = isLearning(next) && next.due <= now + LOOK_AHEAD;
  return {
    cards: isBackSoon ? [...others, next] : others,
    skipped: skipped.filter((id) => id !== next.id),
    answers: isFirst
      ? [
          ...answers,
          { id: next.id, isRemembered: next.last_rating !== Rating.Again },
        ]
      : answers,
  };
}

/** Later, please. */
export const skip = (sitting: Sitting, id: string): Sitting => ({
  ...sitting,
  // Again at the end when it was skipped before.
  cards: [
    ...sitting.cards.filter((card) => card.id !== id),
    ...sitting.cards.filter((card) => card.id === id),
  ],
  skipped: [...sitting.skipped.filter((skipped) => skipped !== id), id],
});
