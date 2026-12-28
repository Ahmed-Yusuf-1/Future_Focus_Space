import { leftOf, type Length, type Timer } from '../timer/clock';

/**
 * What two phones tell each other in a shared session. Both write to one
 * document, and both work out from it what the other one did. Versions up to
 * 1.0.4 use the same fields, except for `phase` and `points`.
 */

export type SharedData = {
  /**
   * `paused` means that somebody has left the app for the moment, and
   * `pausedBy` says who. A timer that was paused has `isPaused`.
   */
  status:
    | 'pending'
    | 'accepted'
    | 'rejected'
    | 'started'
    | 'paused'
    | 'left'
    | 'finished';
  senderName?: string | null;
  senderEmail?: string;
  receiverName?: string | null;
  receiverEmail?: string;
  chosenLength?: number | null;
  isPaused?: boolean;
  pausedBy?: string | null;
  resumedBy?: string | null;
  /** What was left at `syncTimestamp`, in milliseconds. */
  syncedTimeLeft?: number | null;
  syncTimestamp?: number | null;
  phase?: Timer['phase'] | null;
  points?: number | null;
  createdAt?: number;
};

export type Role = 'host' | 'guest';

/** What the other one did, in the order in which it matters. */
export type Happened =
  | 'joined'
  | 'declined'
  | 'started'
  | 'paused'
  | 'resumed'
  | 'went away'
  | 'came back'
  | 'left'
  | 'ended';

const isRunning = ({ status, chosenLength }: SharedData) =>
  // Without a length nobody has started yet, whatever older versions say.
  (status === 'started' || status === 'paused') && !!chosenLength;

const isSame = (one: string | null | undefined, other: string) =>
  !!one && one.toLowerCase() === other.toLowerCase();

const isFriendAway = (data: SharedData, me: string) =>
  data.status === 'paused' && !!data.pausedBy && !isSame(data.pausedBy, me);

export function whatHappened(
  before: SharedData | null,
  now: SharedData,
  { me, role }: { me: string; role: Role },
): Happened[] {
  if (now.status === 'rejected') return ['declined'];
  if (now.status === 'left') return ['left'];
  if (now.status === 'finished') return ['ended'];

  const happened: Happened[] = [];
  if (
    role === 'host' &&
    now.status !== 'pending' &&
    before?.status === 'pending'
  )
    happened.push('joined');
  if (role === 'guest' && isRunning(now) && !(before && isRunning(before)))
    happened.push('started');

  const wasPaused = before?.isPaused ?? false;
  if (now.isPaused && !wasPaused && !isSame(now.pausedBy, me))
    happened.push('paused');
  if (!now.isPaused && wasPaused && !isSame(now.resumedBy, me))
    happened.push('resumed');

  const wasAway = !!before && isFriendAway(before, me);
  if (isFriendAway(now, me) && !wasAway) happened.push('went away');
  if (!isFriendAway(now, me) && wasAway) happened.push('came back');
  return happened;
}

export const stageOf = (data: SharedData) =>
  data.status === 'pending' ? 'waiting' : isRunning(data) ? 'running' : 'ready';

export const isAway = isFriendAway;

const HOUR = 60 * 60_000;

/**
 * Nobody ended it, but nothing can come of it any more: an invitation lasts a
 * day, and a timer that nobody touches stops by itself in less than three hours.
 */
export function isForgotten(data: SharedData, now: number): boolean {
  if (isRunning(data))
    return !!data.syncTimestamp && now - data.syncTimestamp > 3 * HOUR;
  return !!data.createdAt && now - data.createdAt > 24 * HOUR;
}

/** Small differences are normal, because messages take a moment. */
const TOLERANCE = 2000;
/** Older versions do not say which phase they mean. Then this much is another. */
const SURELY_SAME_PHASE = 60_000;

/**
 * The timer both should have now, or null when mine is fine.
 *
 * A message that has just come in is taken as it is, because the clocks of two
 * phones may differ. Only for one that was waiting, for example while the app
 * was away, the time since then is taken off.
 */
export function timerFrom(
  data: SharedData,
  mine: Timer | null,
  { now, isNew }: { now: number; isNew: boolean },
): Timer | null {
  const { chosenLength, syncedTimeLeft, syncTimestamp } = data;
  if (chosenLength !== 25 && chosenLength !== 50) return null;
  const length: Length = chosenLength;

  const isStopped = data.isPaused ?? false;
  const sent = syncedTimeLeft ?? length * 60_000;
  const age =
    isNew || isStopped || !syncTimestamp ? 0 : Math.max(0, now - syncTimestamp);
  // Can be in the past. Then the next phases follow from it.
  const endsAt = now + sent - age;

  const theirs: Timer = {
    phase: data.phase ?? mine?.phase ?? 'focus',
    length,
    points: data.points ?? mine?.points ?? 0,
    endsAt: isStopped ? null : endsAt,
    left: isStopped ? sent : 0,
  };
  if (!mine) return theirs;

  const isSamePhase =
    mine.phase === theirs.phase &&
    mine.points === theirs.points &&
    mine.length === length;
  const difference = Math.abs(
    leftOf(mine, now) - (isStopped ? sent : endsAt - now),
  );
  const isStoppedToo = (mine.endsAt === null) === isStopped;
  if (isSamePhase && isStoppedToo && difference <= TOLERANCE) return null;
  if (!data.phase && difference > SURELY_SAME_PHASE) return null;
  return theirs;
}

/** What the other phone needs to have the same timer. */
export const messageFor = (timer: Timer, left: number, now: number) => ({
  syncedTimeLeft: left,
  syncTimestamp: now,
  phase: timer.phase,
  points: timer.points,
});
