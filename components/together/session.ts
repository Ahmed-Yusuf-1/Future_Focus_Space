import { useEffect, useSyncExternalStore } from 'react';
import { AppState } from 'react-native';
import {
  doc,
  onSnapshot,
  runTransaction,
  updateDoc,
  type DocumentData,
} from 'firebase/firestore';
import { db } from '@/firebase/firebaseConfig';
import { currentPerson, onPersonChanged } from '../data/database';
import { forget, readSaved, save } from '../data/saved';
import { INVITATION_CLOSED, isOpen, type Invitation } from '../invitations';
import { scheduleNotificationIfEnabled } from '../scheduleNotification';
import { explainServerProblem } from '../server/serverProblem';
import { isPaused, minutesOf, type Length } from '../timer/clock';
import { isTimerOnScreen, TIMER_SIGNAL } from '../timer/signals';
import {
  adoptTimer,
  endTimer,
  getTimer,
  goToNextPhase,
  onTimerChanged,
  pauseTimer,
  resumeTimer,
  setShared,
  setTimeLeft,
  startTimer,
  timeLeftNow,
} from '../timer/timer';
import {
  isAway,
  isForgotten,
  messageFor,
  stageOf,
  timerFrom,
  whatHappened,
  type Role,
  type SharedData,
} from './protocol';

/**
 * Studying with somebody else. One person invites (the host) and starts, the
 * other one joins (the guest). After that both can do the same.
 *
 * It belongs to the app and not to a page, like the timer itself.
 */

export type Together = {
  id: string;
  role: Role;
  /** Invited, joined, or studying. */
  stage: 'waiting' | 'ready' | 'running';
  /** First name of the other one, once it is known. */
  friend: string | null;
  /** The address that was invited. */
  email: string | null;
  isFriendAway: boolean;
  isOffline: boolean;
};
/** Something to tell on the timer page. */
export type News = { text: string; isBad: boolean };

const KEY = 'together';
/** So that both can begin at the same moment. */
const HEAD_START_MS = 5000;
const SESSION_GONE = 'The shared session has ended. You can go on alone.';

let me: string | null = null;
let together: Together | null = null;
let news: News | null = null;

const listeners = new Set<() => void>();
const tell = () => listeners.forEach((listener) => listener());
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
export const useTogether = () =>
  useSyncExternalStore(subscribe, () => together);
export const useNews = () => useSyncExternalStore(subscribe, () => news);

export function say(text: string | null, isBad = false) {
  news = text === null ? null : { text, isBad };
  tell();
}

/** Tells it on the timer page, and with a notification to who is elsewhere. */
function report(text: string) {
  say(text);
  if (isTimerOnScreen() && AppState.currentState === 'active') return;
  scheduleNotificationIfEnabled({
    content: { title: 'Studying together', body: text, data: TIMER_SIGNAL },
    trigger: null,
  }).catch((error) => console.warn('Could not notify', error));
}

const explain = (error: unknown, otherwise: string) =>
  explainServerProblem(error, otherwise, 'You are offline. Please try again.');

function set(changed: Together | null) {
  together = changed;
  setShared(changed?.stage === 'running');
  tell();
}

const note = (id: string, role: Role, email: string | null) =>
  save({ [KEY]: JSON.stringify({ id, role, email }) }).catch((error) =>
    console.warn('The shared session is not noted', error),
  );

// ── Telling the other phone ─────────────────────────────────────────────────

const at = (id: string) => doc(db, 'invitations', id);
/** By this, a message from this phone is recognised when it comes back. */
let lastSent = 0;

/** Not waited for: without a connection it is sent as soon as there is one. */
function send(changes: DocumentData) {
  if (!together) return;
  updateDoc(at(together.id), changes).catch((error) => {
    console.warn('The other phone does not know', error);
    say(
      explain(error, 'Your friend’s phone could not be told about this.'),
      true,
    );
  });
}

function timerMessage() {
  const timer = getTimer();
  if (!timer) return {};
  lastSent = Date.now();
  return messageFor(timer, timeLeftNow() ?? 0, lastSent);
}

// ── What the other phone says ───────────────────────────────────────────────

let unfollow = () => {};
let before: SharedData | null = null;
/** False for what may have waited for this phone, see timerFrom(). */
let isLive = false;
let livening: ReturnType<typeof setTimeout> | undefined;

/** The session is over here. The timer goes on alone. */
function stopFollowing() {
  unfollow();
  unfollow = () => {};
  before = null;
  clearTimeout(livening);
}
function over(text: string | null) {
  stopFollowing();
  set(null);
  forget(KEY).catch((error) => console.warn('Still noted', error));
  if (text) report(text);
}

function follow(id: string, role: Role) {
  stopFollowing();
  isLive = false;
  unfollow = onSnapshot(
    at(id),
    { includeMetadataChanges: true },
    (snapshot) => {
      const { fromCache } = snapshot.metadata;
      if (snapshot.exists()) receive(snapshot.data() as SharedData, role);
      // Without a connection it only looks as if it is missing.
      else if (!fromCache) over(SESSION_GONE);
      if (!fromCache) isLive = true;
      if (together && together.isOffline !== fromCache)
        set({ ...together, isOffline: fromCache });
    },
    (error) => {
      console.warn('The shared session is gone', error);
      over(SESSION_GONE);
    },
  );
}

function receive(data: SharedData, role: Role) {
  if (!together || !me) return;
  if (isForgotten(data, Date.now())) {
    const { stage, email } = together;
    return over(
      stage === 'waiting' && email
        ? `${email} did not answer your invitation.`
        : null,
    );
  }
  const happened = whatHappened(before, data, { me, role });
  const isNewMessage = before?.syncTimestamp !== data.syncTimestamp;
  before = data;

  const name = (role === 'host' ? data.receiverName : data.senderName)?.trim();
  const friend = name || 'Your friend';
  if (happened.includes('declined'))
    return over(`${data.receiverEmail} cannot join right now.`);
  if (happened.includes('left'))
    return over(`${friend} has left the session. You can go on alone.`);
  if (happened.includes('ended')) {
    endTimer();
    return over(`${friend} ended the session.`);
  }

  const stage = stageOf(data);
  const isFriendAway = isAway(data, me);
  if (
    together.stage !== stage ||
    together.friend !== (name || null) ||
    together.isFriendAway !== isFriendAway
  )
    set({ ...together, stage, friend: name || null, isFriendAway });

  if (stage === 'running') {
    const isMine = data.syncTimestamp === lastSent && !!getTimer();
    if (isNewMessage && !isMine) {
      const theirs = timerFrom(data, getTimer(), {
        now: Date.now(),
        isNew: isLive,
      });
      if (theirs) adoptTimer(theirs);
    }
    // Versions up to 1.0.4 pause without saying what is left.
    if (happened.includes('paused')) pauseTimer();
    if (happened.includes('resumed')) resumeTimer();
    if (happened.includes('paused')) report(`${friend} paused the timer.`);
    if (happened.includes('resumed')) report(`${friend} resumed the timer.`);
  }
  if (happened.includes('joined')) report(`${friend} has joined.`);
  if (happened.includes('started')) report(`${friend} started the timer.`);
  comeBack();
}

/** Tells that I am here again, after the app was away or closed. */
function comeBack() {
  if (AppState.currentState !== 'active' || !before || !me) return;
  if (
    before.status === 'paused' &&
    before.pausedBy?.toLowerCase() === me.toLowerCase()
  )
    send({ status: 'started' });
}

// ── What people do ──────────────────────────────────────────────────────────

/** After the server has sent an invitation. */
export function waitForFriend(id: string, email: string) {
  say(null);
  set({
    id,
    role: 'host',
    stage: 'waiting',
    friend: null,
    email,
    isFriendAway: false,
    isOffline: false,
  });
  void note(id, 'host', email);
  follow(id, 'host');
}

/** Answers an invitation. Returns what went wrong, or null. */
export async function answer(
  invitation: Invitation,
  isYes: boolean,
  myName: string,
): Promise<string | null> {
  try {
    await runTransaction(db, async (transaction) => {
      const found = await transaction.get(at(invitation.id));
      if (!found.exists() || !isOpen(found.data() as Invitation))
        throw new Error(INVITATION_CLOSED);
      transaction.update(
        at(invitation.id),
        isYes
          ? { status: 'accepted', receiverName: myName }
          : { status: 'rejected' },
      );
    });
  } catch (error) {
    if (error instanceof Error && error.message === INVITATION_CLOSED)
      return INVITATION_CLOSED;
    return explain(error, 'That did not work. Please try again.');
  }
  if (!isYes) return null;
  // Two people who invited each other would both wait.
  leave();
  say(null);
  set({
    id: invitation.id,
    role: 'guest',
    stage: 'ready',
    friend: invitation.senderName?.trim() || null,
    email: null,
    isFriendAway: false,
    isOffline: false,
  });
  void note(invitation.id, 'guest', null);
  follow(invitation.id, 'guest');
  return null;
}

/** Takes an invitation back, or leaves before it has begun. */
export function leave() {
  if (!together) return;
  send({ status: 'left' });
  over(null);
}

/** The host starts for both. */
export function startTogether(length: Length) {
  say(null);
  startTimer(length);
  setTimeLeft(length * 60_000 + HEAD_START_MS);
  send({
    status: 'started',
    startTime: Date.now(),
    chosenLength: length,
    isPaused: false,
    pausedBy: null,
    pausedAt: null,
    resumedBy: null,
    ...timerMessage(),
  });
}

export function togglePauseForBoth() {
  const timer = getTimer();
  if (!timer) return;
  say(null);
  const pauses = !isPaused(timer);
  if (pauses) pauseTimer();
  else resumeTimer();
  if (together?.stage !== 'running') return;
  send({
    isPaused: pauses,
    pausedBy: pauses ? me : null,
    pausedAt: pauses ? Date.now() : null,
    resumedBy: pauses ? null : me,
    ...timerMessage(),
  });
}

export function endForBoth() {
  say(null);
  if (together?.stage === 'running') {
    send({ status: 'finished' });
    over(null);
  }
  endTimer();
}

export function goOnForBoth() {
  goToNextPhase();
  if (together?.stage === 'running') send(timerMessage());
}

// ── For as long as the app is open ──────────────────────────────────────────

onPersonChanged(() => {
  stopFollowing();
  news = null;
  set(null);
});

async function load() {
  const person = currentPerson();
  const text = await readSaved(KEY);
  if (!text || together || currentPerson() !== person) return;
  const { id, role, email } = JSON.parse(text);
  if (typeof id !== 'string' || (role !== 'host' && role !== 'guest')) return;
  set({
    id,
    role,
    stage: 'waiting',
    friend: null,
    email: typeof email === 'string' ? email : null,
    isFriendAway: false,
    isOffline: true,
  });
  follow(id, role);
  // What was known when the app was closed is no news.
  const timer = getTimer();
  if (timer)
    before = {
      status: 'started',
      chosenLength: timer.length,
      isPaused: isPaused(timer),
    };
}

/** Phases follow each other on both phones. The host says so to be sure. */
function tellNewPhase() {
  let known = getTimer();
  return onTimerChanged(() => {
    const timer = getTimer();
    const isNext =
      timer &&
      known &&
      (timer.phase !== known.phase || timer.points !== known.points);
    known = timer;
    if (
      isNext &&
      together?.role === 'host' &&
      together.stage === 'running' &&
      AppState.currentState === 'active' &&
      // Not for one that this phone has just been told.
      Math.abs((timeLeftNow() ?? 0) - minutesOf(timer) * 60_000) < 2000
    )
      send(timerMessage());
  });
}

/** Keeps a shared session going for the person with this address. */
export function useTogetherAs(email: string | null, isTimerKnown: boolean) {
  useEffect(() => {
    if (!email || !isTimerKnown) return;
    me = email;
    load().catch((error) =>
      console.warn('Could not read the shared session', error),
    );
    const phases = tellNewPhase();
    const appState = AppState.addEventListener('change', (nowIn) => {
      if (nowIn === 'active') {
        isLive = false;
        clearTimeout(livening);
        livening = setTimeout(() => (isLive = true), HEAD_START_MS);
        comeBack();
      } else if (nowIn === 'background' && together?.stage === 'running')
        send({ status: 'paused', pausedBy: me });
    });
    return () => {
      me = null;
      phases();
      appState.remove();
    };
  }, [email, isTimerKnown]);
}
