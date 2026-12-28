import { DEEP_LENGTHS, type DeepLength } from '../timer/clock';

/**
 * What Deep Work remembers besides the timer: the one thing somebody works on,
 * what came to their mind meanwhile, and what they did before.
 */

export type Later = { id: string; text: string };
export type Past = {
  /** When it began. */
  at: number;
  minutes: number;
  goal: string;
  isDone: boolean;
};
export type DeepWork = {
  goal: string;
  length: DeepLength;
  startedAt: number | null;
  /** Minutes of a session that was ended early, until they say how it went. */
  endedAfter: number | null;
  later: Later[];
  /** The newest first. */
  past: Past[];
};

export const NOTHING: DeepWork = {
  goal: '',
  length: 60,
  startedAt: null,
  endedAfter: null,
  later: [],
  past: [],
};
const MOST_PAST = 20;
/** Room for a sentence. */
export const LONGEST_TEXT = 200;

const clean = (text: string) => text.trim().replace(/\s+/g, ' ');

export const checkGoal = (goal: string) =>
  clean(goal) ? null : 'Write down one thing. It keeps you on track.';

export const begin = (
  now: DeepWork,
  goal: string,
  length: DeepLength,
  at: number,
): DeepWork => ({
  ...now,
  goal: clean(goal),
  length,
  startedAt: at,
  endedAfter: null,
});

export const keepForLater = (now: DeepWork, { id, text }: Later): DeepWork =>
  clean(text)
    ? { ...now, later: [...now.later, { id, text: clean(text) }] }
    : now;

export const letGo = (now: DeepWork, id: string): DeepWork => ({
  ...now,
  later: now.later.filter((thought) => thought.id !== id),
});

/** What is not done yet stays the thing to work on. */
export const finish = (
  now: DeepWork,
  minutes: number,
  isDone: boolean,
  at: number,
): DeepWork => ({
  ...now,
  goal: isDone ? '' : now.goal,
  startedAt: null,
  endedAfter: null,
  past: [
    { at: now.startedAt ?? at, minutes, goal: now.goal, isDone },
    // Nobody has to go on with what is done now.
    ...now.past.map((one) =>
      isDone && one.goal === now.goal ? { ...one, isDone } : one,
    ),
  ].slice(0, MOST_PAST),
});

/** Takes over what is right in something that was saved. */
export function readDeepWork(text: string | null): DeepWork {
  if (text === null) return NOTHING;
  try {
    const saved = JSON.parse(text) as Partial<Record<keyof DeepWork, unknown>>;
    const list = <Item>(value: unknown, isItem: (item: Item) => boolean) =>
      (Array.isArray(value) ? (value as Item[]) : []).filter(
        (item) => !!item && isItem(item),
      );
    const numberOrNull = (value: unknown) =>
      typeof value === 'number' && Number.isFinite(value) ? value : null;
    return {
      goal: typeof saved.goal === 'string' ? saved.goal : '',
      length:
        DEEP_LENGTHS.find((length) => length === saved.length) ??
        NOTHING.length,
      startedAt: numberOrNull(saved.startedAt),
      endedAfter: numberOrNull(saved.endedAfter),
      later: list<Later>(
        saved.later,
        ({ id, text }) => typeof id === 'string' && typeof text === 'string',
      ),
      past: list<Past>(
        saved.past,
        ({ at, minutes, goal }) =>
          Number.isFinite(at) &&
          Number.isFinite(minutes) &&
          typeof goal === 'string',
      ),
    };
  } catch {
    return NOTHING;
  }
}
