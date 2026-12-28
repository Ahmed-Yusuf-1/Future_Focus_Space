import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import { saveTimer } from '../data/activity';
import { currentPerson, onPersonChanged } from '../data/database';
import { newId } from '../data/newId';
import { readSaved } from '../data/saved';
import { getSettings, onSettingChange } from '../settings';
import {
  advance,
  isDeep,
  isPaused,
  isWaiting,
  leftOf,
  minutesDone,
  minutesOf,
  next,
  pause,
  readTimer,
  resume,
  setLeft,
  start,
  type Finished,
  type StartsItself,
  type Timer,
} from './clock';
import { putAwaySignals, updateSignals } from './signals';
import { playPhase } from './sounds';

/**
 * The timer of the person who is using the app. It belongs to the app and not
 * to a page, so it goes on wherever they are, and when the app is closed.
 */

export const TIMER_KEY = 'timer';

let timer: Timer | null = null;
/** Whether it was read. When that fails it is tried again later. */
let state: 'loading' | 'failed' | 'ready' = 'loading';
/** Kept until they are saved for certain. Each has an id, so none counts twice. */
let unsaved: (Finished & { id: string })[] = [];

const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listener) => listener());
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const isInFront = () => AppState.currentState === 'active';

// ── Changing it ─────────────────────────────────────────────────────────────

/** Applies at once. The timer goes on even if this cannot be saved. */
function set(changed: Timer | null, finished: Finished[] = []) {
  timer = changed;
  state = 'ready';
  unsaved.push(...finished.map((session) => ({ ...session, id: newId() })));
  tell();
  waitForEnd();
  void persist();
  void updateSignals(timer, startsItself());
}

async function persist() {
  const saving = unsaved;
  try {
    await saveTimer(timer && JSON.stringify(timer), saving);
    unsaved = unsaved.filter((session) => !saving.includes(session));
  } catch (error) {
    // Tried again with the next change, and when the app comes back.
    console.warn('Could not save the timer', error);
  }
}

export const startTimer = (length: Timer['length']) =>
  set(start(length, Date.now()));
export const endTimer = () => set(null);

/** Less than this was only a try. */
const LEAST_MINUTES = 5;
/**
 * Ends Deep Work early. Unlike a Pomodoro session, what was done until now
 * counts: two hours are too much to lose. Tells how many minutes that were.
 */
export function endDeepTimer(): number {
  if (!timer || !isDeep(timer) || isWaiting(timer)) return 0;
  const endedAt = Date.now();
  const minutes = minutesDone(timer, endedAt);
  const counts = minutes >= LEAST_MINUTES;
  set(null, counts ? [{ endedAt, minutes }] : []);
  return counts ? minutes : 0;
}
export function pauseTimer() {
  if (timer?.endsAt) set(pause(timer, Date.now()));
}
export function resumeTimer() {
  if (timer && isPaused(timer)) set(resume(timer, Date.now()));
}
export const togglePause = () =>
  timer && isPaused(timer) ? resumeTimer() : pauseTimer();

/** Begins the next phase, when this one is over or is a break to skip. */
export function goToNextPhase() {
  if (!timer || isDeep(timer)) return;
  if (timer.phase === 'focus' && !isWaiting(timer)) return;
  set(next(timer, Date.now()));
}

/** For a session with somebody else, where both phones should agree. */
export function setTimeLeft(left: number) {
  if (timer) set(setLeft(timer, left, Date.now()));
}

// ── When a phase ends ───────────────────────────────────────────────────────

const ALWAYS: StartsItself = { startFocus: true, startBreak: true };
let settings: StartsItself = ALWAYS;
let isShared = false;
/** Together, both phones follow the same rule, whatever each one has set. */
const startsItself = () => (isShared ? ALWAYS : settings);

/** Whether somebody else has the same timer. */
export function setShared(shared: boolean) {
  if (isShared === shared) return;
  isShared = shared;
  if (timer) void updateSignals(timer, startsItself());
}

/** The person has just allowed notifications. */
export const signalsAllowed = () => updateSignals(timer, startsItself());

/** Takes over the timer of somebody else. What it has finished is not mine. */
export const adoptTimer = (theirs: Timer) =>
  set(advance(theirs, Date.now(), ALWAYS, false).timer);

let ending: ReturnType<typeof setTimeout> | undefined;

/** Moves on if a phase has ended, also several while nobody was looking. */
function catchUp(isAttended: boolean) {
  if (!timer) return;
  const now = advance(timer, Date.now(), startsItself(), isAttended);
  if (now.timer === timer) return;
  set(now.timer, now.finished);
  // One that does not start by itself sounds as well, to say that it is time.
  if (isAttended)
    void playPhase(
      isWaiting(now.timer) ? next(now.timer, Date.now()) : now.timer,
    );
}

function waitForEnd() {
  clearTimeout(ending);
  if (!timer?.endsAt) return;
  ending = setTimeout(
    () => {
      catchUp(isInFront());
      waitForEnd();
    },
    // Checked again now and then, in case the clock of the phone is changed.
    Math.min(leftOf(timer, Date.now()), 60_000),
  );
}

// ── Whose it is ─────────────────────────────────────────────────────────────

// Somebody else is using the app, or nobody. Not when a guest signs in: then
// the timer that is running comes along.
onPersonChanged(() => {
  timer = null;
  state = 'loading';
  unsaved = [];
  clearTimeout(ending);
  tell();
  // For somebody new load() puts the signals right.
  if (currentPerson() === null) void updateSignals(null, ALWAYS);
});

async function load() {
  const person = currentPerson();
  settings = await getSettings();
  // Started in the meantime, or brought along by a guest.
  if (person === null || timer) return;
  const saved = await readSaved(TIMER_KEY);
  if (currentPerson() !== person || timer) return;
  timer = readTimer(saved);
  state = 'ready';
  tell();
  waitForEnd();
  catchUp(false);
  void updateSignals(timer, startsItself());
}

/** Keeps the timer going for as long as this person uses the app. */
export function useTimerOf(person: string | null): void {
  useEffect(() => {
    if (!person) return;
    const loadIt = () =>
      load().catch((error) => {
        console.warn('Could not read the timer', error);
        state = 'failed';
        tell();
      });
    void loadIt();

    const unfollow = onSettingChange((name) => {
      void getSettings().then((now) => {
        settings = now;
        if (name !== 'focusMinutes') void updateSignals(timer, startsItself());
      });
    });
    const appState = AppState.addEventListener('change', (nowIn) => {
      if (nowIn !== 'active') return;
      if (state === 'failed') void loadIt();
      catchUp(false);
      waitForEnd();
      if (unsaved.length > 0) void persist();
      void putAwaySignals();
    });
    return () => {
      unfollow();
      appState.remove();
    };
  }, [person]);
}

// ── Showing it ──────────────────────────────────────────────────────────────

export const getTimer = () => timer;
export const onTimerChanged = subscribe;
export const useTimer = () => useSyncExternalStore(subscribe, getTimer);
/** False for the first moments, in which it is not certain what to show. */
export const useIsTimerKnown = () =>
  useSyncExternalStore(subscribe, () => state !== 'loading');

/** A shared one starts a few seconds ahead. Until then it stands still. */
const secondsLeft = () =>
  timer
    ? Math.min(
        Math.ceil(leftOf(timer, Date.now()) / 1000),
        minutesOf(timer) * 60,
      )
    : 0;

/** Calls back whenever the number of seconds changes. */
function subscribeToSeconds(listener: () => void) {
  let ticking: ReturnType<typeof setTimeout>;
  const tick = () => {
    clearTimeout(ticking);
    listener();
    if (!timer?.endsAt) return;
    const left = leftOf(timer, Date.now());
    ticking = setTimeout(tick, left % 1000 || 1000);
  };
  tick();
  const unsubscribe = subscribe(tick);
  return () => {
    clearTimeout(ticking);
    unsubscribe();
  };
}

/** Only what uses this is drawn again every second. */
export const useSecondsLeft = () =>
  useSyncExternalStore(subscribeToSeconds, secondsLeft);

const minutesLeft = () => Math.ceil(secondsLeft() / 60);
export const useMinutesLeft = () =>
  useSyncExternalStore(subscribeToSeconds, minutesLeft);

/** For the other phone. What shows it uses useSecondsLeft(). */
export const timeLeftNow = () => (timer ? leftOf(timer, Date.now()) : null);
