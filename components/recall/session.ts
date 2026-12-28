import type { Question, Quiz, RecallScores } from '../server/calls';
import { isQuestion } from '../data/topics';

/**
 * One time of studying a topic: a question, an answer from memory, the right
 * answer, and what was missed once more at the end. Without the phone or the
 * server, and never changed in place, so that it can be saved after each step.
 */
export type Try = {
  /** What they wrote, or null for "I don't know". */
  text: string | null;
  /** Which of the points were in it. */
  had: boolean[];
};
export type Recall = {
  topic: string;
  summary: string;
  questions: Question[];
  /** For each question, all tries so far. */
  tries: Try[][];
  /** The questions that are still to come in this round. */
  queue: number[];
  /** What was answered and not looked at yet. */
  given: { text: string | null } | null;
  /** What was hard before. The spoken explanation should be about it. */
  weaknesses: string[];
  /** After explaining it out loud. */
  scores: RecallScores | null;
  /** The block of flashcards the missed ones went to. */
  keptIn: string | null;
  /** It is from the last time, because a new quiz could not be made. */
  isOld: boolean;
  /** When something was done last. */
  at: number;
};

export const begin = (
  topic: string,
  { summary, questions }: Quiz,
  { weaknesses, isOld }: { weaknesses: string[]; isOld: boolean },
  now: number,
): Recall => ({
  topic,
  summary,
  questions,
  tries: questions.map(() => []),
  queue: questions.map((_, place) => place),
  given: null,
  weaknesses,
  scores: null,
  keptIn: null,
  isOld,
  at: now,
});

export const isOver = ({ queue }: Recall) => queue.length === 0;

/** Null for somebody who does not know. */
export const give = (
  recall: Recall,
  text: string | null,
  now: number,
): Recall =>
  recall.given || isOver(recall)
    ? recall
    : { ...recall, given: { text: text?.trim() || null }, at: now };

/** After they compared their answer with the right one. */
export function check(recall: Recall, had: boolean[], now: number): Recall {
  const { queue, given, tries } = recall;
  if (!given) return recall;
  const [place, ...queueLeft] = queue;
  const one: Try = { text: given.text, had };
  return {
    ...recall,
    tries: tries.map((all, at) => (at === place ? [...all, one] : all)),
    queue: queueLeft,
    given: null,
    at: now,
  };
}

const isRight = (one: Try | undefined) =>
  !!one && one.had.length > 0 && one.had.every(Boolean);

const placesWhere = (
  { tries }: Recall,
  isWanted: (all: Try[]) => boolean,
): number[] =>
  tries.flatMap((all, place) => (all.length && isWanted(all) ? [place] : []));

/** Known without help. */
export const knownAtOnce = (recall: Recall) =>
  placesWhere(recall, (all) => isRight(all[0]));
/** These should come back on another day, also when they went well later. */
export const missedAtFirst = (recall: Recall) =>
  placesWhere(recall, (all) => !isRight(all[0]));
/** Not right until now. */
export const stillMissed = (recall: Recall) =>
  placesWhere(recall, (all) => !isRight(all.at(-1)));

/** Another round with what was missed. */
export const again = (recall: Recall, now: number): Recall =>
  isOver(recall) ? { ...recall, queue: stillMissed(recall), at: now } : recall;

/** Takes the question out for good, for example because it is wrong. */
export const drop = (recall: Recall, now: number): Recall => {
  const [place, ...queue] = recall.queue;
  const tries = recall.tries.map((all, at) => (at === place ? [] : all));
  return { ...recall, tries, queue, given: null, at: now };
};

/** What to come back to the next time, without anything twice. */
export function whatWasHard(recall: Recall): string[] {
  const concepts = missedAtFirst(recall)
    .map((place) => recall.questions[place].concept)
    .filter(Boolean);
  const all = [...concepts, ...(recall.scores?.weaknesses ?? [])];
  const seen = new Set<string>();
  return all.filter((name) => {
    const key = name.toLowerCase();
    return !seen.has(key) && seen.add(key);
  });
}

/** A finished one from another day is not shown again. */
const FORGET_AFTER = 60 * 60_000;

/** What was saved, or null when there is nothing to go on with. */
export function readRecall(text: string | null, now: number): Recall | null {
  if (!text) return null;
  try {
    const saved = JSON.parse(text) as Recall;
    const { topic, questions, tries, queue, at } = saved;
    const count = questions.length;
    const isWhole =
      typeof topic === 'string' &&
      count > 0 &&
      questions.every(isQuestion) &&
      tries.length === count &&
      tries.every(Array.isArray) &&
      queue.every((place) => Number.isInteger(place) && place < count);
    if (!isWhole) return null;
    return isOver(saved) && now - at > FORGET_AFTER ? null : saved;
  } catch {
    return null;
  }
}
