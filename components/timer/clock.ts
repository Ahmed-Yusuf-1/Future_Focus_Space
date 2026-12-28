/**
 * How the timer works, without the phone: which phase follows which, and what is
 * left of one at a certain moment.
 *
 * A phase only knows when it ends. Nothing is counted down, so nothing can run
 * slow, be forgotten or have to be caught up when the app was away.
 */

export type Length = 25 | 50;
/** Deep Work: one long session, and nothing after it. */
export const DEEP_LENGTHS = [60, 90, 120] as const;
export type DeepLength = (typeof DEEP_LENGTHS)[number];

export type Timer = {
  phase: 'focus' | 'break';
  /** Minutes of a focus session. Its length says which kind of timer it is. */
  length: Length | DeepLength;
  /** What was done since the last long break: 1 for 25 minutes, 2 for 50. */
  points: number;
  /** When this phase ends, or null while it stands still. */
  endsAt: number | null;
  /** What is left while it stands still. 0 waits for the next phase. */
  left: number;
};

/** A focus session that was done to the end. */
export type Finished = { endedAt: number; minutes: number };

/** Which phases start by themselves. */
export type StartsItself = { startFocus: boolean; startBreak: boolean };

export const UNTIL_LONG_BREAK = 4;
const LONG_BREAK = 30;
const MINUTE = 60_000;
/** Two people who start together get a few seconds more. */
const MOST_EXTRA = 10_000;

type Pomodoro = Timer & { length: Length };
export const isPomodoro = (timer: Timer): timer is Pomodoro =>
  timer.length === 25 || timer.length === 50;
export const isDeep = (timer: Timer) => !isPomodoro(timer);

export const isLongBreak = ({ phase, points }: Timer) =>
  phase === 'break' && points === 0;

export const minutesOf = (timer: Timer) => {
  if (timer.phase === 'focus') return timer.length;
  if (isLongBreak(timer)) return LONG_BREAK;
  return timer.length === 25 ? 5 : 10;
};

export function leftOf(timer: Timer, now: number): number {
  if (timer.endsAt === null) return timer.left;
  // More than the whole phase means that the clock of the phone was turned back.
  const most = minutesOf(timer) * MINUTE + MOST_EXTRA;
  return Math.min(most, Math.max(0, timer.endsAt - now));
}

export const isWaiting = ({ endsAt, left }: Timer) =>
  endsAt === null && left === 0;
export const isPaused = ({ endsAt, left }: Timer) =>
  endsAt === null && left > 0;

/** Whole minutes of this phase that are over. */
export const minutesDone = (timer: Timer, now: number) =>
  Math.floor((minutesOf(timer) * MINUTE - leftOf(timer, now)) / MINUTE);

const starting = (timer: Omit<Timer, 'endsAt' | 'left'>, at: number): Timer => {
  const next = { ...timer, endsAt: null, left: 0 };
  return { ...next, endsAt: at + minutesOf(next) * MINUTE };
};

export const start = (length: Timer['length'], now: number): Timer =>
  starting({ phase: 'focus', length, points: 0 }, now);

export const pause = (timer: Timer, now: number): Timer => ({
  ...timer,
  left: leftOf(timer, now),
  endsAt: null,
});

export const resume = (timer: Timer, now: number): Timer =>
  isPaused(timer) ? { ...timer, endsAt: now + timer.left, left: 0 } : timer;

/** Says how much is left, for two phones that should agree. */
export const setLeft = (timer: Timer, left: number, now: number): Timer =>
  timer.endsAt === null
    ? { ...timer, left: Math.max(0, left) }
    : { ...timer, endsAt: now + Math.max(0, left) };

/** The phase after this one, beginning at a certain moment. */
export function next({ phase, length, points }: Timer, at: number): Timer {
  if (phase === 'break')
    return starting({ phase: 'focus', length, points }, at);
  const done = points + (length === 25 ? 1 : 2);
  return starting(
    { phase: 'break', length, points: done >= UNTIL_LONG_BREAK ? 0 : done },
    at,
  );
}

/**
 * What has become of a timer until now. Phases that start by themselves follow
 * each other without a gap, also while the app is closed.
 *
 * After a long break it waits for somebody, unless they have the app open.
 * Otherwise a timer that was forgotten would collect study time all night.
 */
export function advance(
  timer: Timer,
  now: number,
  startsItself: StartsItself,
  isAttended: boolean,
): { timer: Timer; finished: Finished[] } {
  const finished: Finished[] = [];
  let current = timer;
  while (current.endsAt !== null && current.endsAt <= now) {
    const end = current.endsAt;
    if (current.phase === 'focus')
      finished.push({ endedAt: end, minutes: current.length });
    const goesOn =
      isPomodoro(current) &&
      (current.phase === 'focus'
        ? startsItself.startBreak
        : startsItself.startFocus && (isAttended || !isLongBreak(current)));
    current = goesOn
      ? next(current, end)
      : { ...current, endsAt: null, left: 0 };
  }
  return { timer: current, finished };
}

/** The phases that will end if nobody touches the phone, for the signals. */
export function comingEnds(
  timer: Timer,
  startsItself: StartsItself,
): {
  at: number;
  phase: Timer['phase'];
  isBeforeLongBreak: boolean;
  isDeep: boolean;
}[] {
  const ends = [];
  let current = timer;
  while (current.endsAt !== null) {
    const at = current.endsAt;
    const { phase } = current;
    ends.push({
      at,
      phase,
      isBeforeLongBreak: phase === 'focus' && next(current, at).points === 0,
      isDeep: isDeep(current),
    });
    current = advance(current, at, startsItself, false).timer;
  }
  return ends;
}

/** What was saved, or null when it is not a timer. */
export function readTimer(text: string | null): Timer | null {
  if (text === null) return null;
  try {
    const { phase, length, points, endsAt, left } = JSON.parse(text);
    const isTimer =
      (phase === 'focus' || phase === 'break') &&
      (length === 25 ||
        length === 50 ||
        (DEEP_LENGTHS.includes(length) && phase === 'focus')) &&
      Number.isInteger(points) &&
      points >= 0 &&
      points < UNTIL_LONG_BREAK &&
      (endsAt === null || Number.isFinite(endsAt)) &&
      Number.isFinite(left) &&
      left >= 0;
    return isTimer ? { phase, length, points, endsAt, left } : null;
  } catch {
    return null;
  }
}
