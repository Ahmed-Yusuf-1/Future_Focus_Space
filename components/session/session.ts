import { useSyncExternalStore } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import * as Notifications from 'expo-notifications';
import { onIdTokenChanged, signOut, type User } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { auth, authApiKey, db } from '@/firebase/firebaseConfig';
import { updateEventReminders } from '../calendarReminders';
import { deletePerson, GUEST, switchTo } from '../data/database';
import {
  deleteKeysOf,
  markOnboardingDue,
  markOnboardingSeen,
  readOnboardingDue,
  readSavedLaunch,
  saveGuestMode,
  savedUserKey,
  saveSignUpDraft,
  type SavedLaunch,
  type SignUpDraft,
} from './savedLaunch';
import { fromFirebaseUser, isSameUser, type SessionUser } from './sessionUser';
import { stageFor, type Stage } from './stage';

/**
 * Who is using the app, in one place.
 *
 * It starts from what was saved on the phone and is corrected by Firebase when
 * the server has answered. Screens read it with `useSession()`.
 */

/** Something the sign-in screen should explain. */
export type SessionNotice =
  | { kind: 'ended' }
  | { kind: 'emailConfirmed'; email: string }
  | { kind: 'linkWaits' };

export type Session = {
  stage: Stage;
  user: SessionUser | null;
  notice: SessionNotice | null;
};

type State = {
  user: SessionUser | null;
  isGuest: boolean;
  onboardingDue: boolean;
  notice: SessionNotice | null;
};

let state: State = {
  user: null,
  isGuest: false,
  onboardingDue: false,
  notice: null,
};
let session: Session = { stage: 'signedOut', user: null, notice: null };
const listeners = new Set<() => void>();

function update(change: Partial<State>) {
  const next = { ...state, ...change };
  // The same person with the same details must not redraw every screen.
  if (isSameUser(next.user, state.user)) next.user = state.user;
  state = next;

  const stage = stageFor(state);
  if (
    stage === session.stage &&
    state.user === session.user &&
    state.notice === session.notice
  ) {
    return;
  }
  session = { stage, user: state.user, notice: state.notice };
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const getSession = () => session;
export const useSession = () =>
  useSyncExternalStore(subscribe, getSession, getSession);
export const useSessionUser = () => useSession().user;

// ── Starting ────────────────────────────────────────────────────────────────

let loading: Promise<SavedLaunch> | null = null;

/** Reads the phone and uses the result, before Firebase has answered. */
export function loadSession(): Promise<SavedLaunch> {
  loading ??= startFromPhone();
  return loading;
}

async function startFromPhone(): Promise<SavedLaunch> {
  const saved = await readSavedLaunch(authApiKey);
  if (saved.isGuest) await switchTo(GUEST);
  if (saved.user) {
    // Both, when the app was closed while a guest was signing in.
    await switchTo(saved.user.uid).catch(report);
    if (saved.isGuest) void saveGuestMode(false).catch(() => {});
  }
  signUpDraft = saved.signUpDraft;
  update({
    user: saved.user,
    isGuest: saved.isGuest,
    onboardingDue: saved.onboardingDue,
  });
  return saved;
}

/** A sign-up form that was half filled in when the app was closed. */
let signUpDraft: SignUpDraft | null = null;
export const getSignUpDraft = () => signUpDraft;

export function keepSignUpDraft(draft: SignUpDraft | null): void {
  signUpDraft = draft;
  void saveSignUpDraft(draft).catch(() => {});
}

/** The person who is signing out, until Firebase has finished doing so. */
let leaving: string | null = null;
let hasLeft: Promise<void> = Promise.resolve();
let latest = 0;

/** Signing in waits for this, so that an earlier sign-out cannot undo it. */
export const whenSignedOut = () => hasLeft;

/** Follows Firebase from here on. Call it once the saved session is loaded. */
export function followFirebase(): () => void {
  // Unlike onAuthStateChanged, this also reports a confirmed email address.
  return onIdTokenChanged(auth, (user) => {
    void onFirebaseUser(user);
  });
}

/** An address that signs the person out once they have confirmed it. */
let newEmail: string | null = null;
export const expectNewEmail = (email: string) => {
  newEmail = email;
};

function noticeForDropped(): SessionNotice {
  const email = newEmail;
  newEmail = null;
  return email ? { kind: 'emailConfirmed', email } : { kind: 'ended' };
}

const report = (error: unknown) => console.warn('Session', error);

/** Nobody can read or save study data until somebody signs in again. */
function closeData(): void {
  void switchTo(null).catch(report);
  // Reminders name what someone studies, so they leave with that person.
  void Notifications.cancelAllScheduledNotificationsAsync().catch(() => {});
}

async function onFirebaseUser(firebaseUser: User | null): Promise<void> {
  const turn = ++latest;

  if (!firebaseUser) {
    // Firebase dropped someone we thought was signed in: the account was
    // deleted, disabled, or its password was changed on another device.
    const wasDropped = state.user !== null && leaving === null;
    if (wasDropped) closeData();
    update({
      user: null,
      onboardingDue: false,
      ...(wasDropped ? { notice: noticeForDropped() } : null),
    });
    return;
  }

  if (firebaseUser.uid === leaving) return;

  if (firebaseUser.uid === state.user?.uid) {
    update({ user: fromFirebaseUser(firebaseUser) });
    return;
  }

  // Somebody new. Their data must be in place before any screen can read it.
  await switchTo(firebaseUser.uid).catch(report);
  void updateEventReminders();
  const user = fromFirebaseUser(firebaseUser);
  const onboardingDue = await readOnboardingDue(user).catch(() => false);
  if (turn !== latest) return;

  void saveGuestMode(false).catch(() => {});
  keepSignUpDraft(null);
  update({ user, onboardingDue, isGuest: false, notice: null });
}

// ── Changing ────────────────────────────────────────────────────────────────

/** Shows a change that Firebase does not announce, such as a new name. */
export function refreshUser(): void {
  const user = auth.currentUser;
  if (user && user.uid === state.user?.uid)
    update({ user: fromFirebaseUser(user) });
}

export async function startGuest(): Promise<void> {
  await switchTo(GUEST);
  void saveGuestMode(true).catch(() => {});
  update({ isGuest: true, notice: null });
}

/** For an account that was created just now. */
export function startOnboarding(uid: string): void {
  void markOnboardingDue(uid).catch(() => {});
  if (state.user?.uid === uid) update({ onboardingDue: true });
}

export function finishOnboarding(): void {
  if (!state.user) return;
  void markOnboardingSeen(state.user.uid).catch(() => {});
  update({ onboardingDue: false });
}

/** Says why a link did not open what it promised. */
export function explainWaitingLink(): void {
  update({ notice: { kind: 'linkWaits' } });
}

export function dismissNotice(): void {
  update({ notice: null });
}

/** Waits for the work, but no longer than this. */
function atMost(ms: number, work: Promise<unknown>): Promise<unknown> {
  let timer: ReturnType<typeof setTimeout>;
  const limit = new Promise<void>((resolve) => {
    timer = setTimeout(resolve, ms);
  });
  return Promise.race([work, limit]).finally(() => clearTimeout(timer));
}

/**
 * Signs out on this phone. The screens change at once; the rest happens behind
 * them and does not depend on a connection.
 */
export function signOutHere(
  notice: SessionNotice | null = null,
  { isAccountGone = false } = {},
): Promise<void> {
  const user = state.user;
  newEmail = null;
  if (user) {
    leaving = user.uid;
    closeData();
  }
  update({ user: null, onboardingDue: false, isGuest: false, notice });
  if (user) hasLeft = leave(user, isAccountGone);
  return hasLeft;
}

async function leave(user: SessionUser, isAccountGone: boolean): Promise<void> {
  try {
    // If the app is closed now, it must not open signed in.
    await AsyncStorage.removeItem(savedUserKey(authApiKey)).catch(() => {});
    // The server still accepts this for up to an hour after an account was
    // deleted, and it would create the deleted profile again.
    if (!isAccountGone && auth.currentUser?.uid === user.uid) {
      // Otherwise this phone keeps getting their invitations.
      const forgetPhone = setDoc(
        doc(db, 'users', user.uid),
        { pushToken: null },
        { merge: true },
      );
      await atMost(2000, forgetPhone).catch(() => {});
    }
    // Lets the next person choose their own Google account.
    await atMost(2000, GoogleSignin.signOut()).catch(() => {});
    await signOut(auth).catch(() => {});
  } finally {
    leaving = null;
  }
}

/** After the account itself is gone from the server. */
export async function forgetDeletedAccount(): Promise<void> {
  const { user } = state;
  await signOutHere(null, { isAccountGone: true });
  if (!user) return;
  await deletePerson(user.uid);
  await deleteKeysOf(user.uid, user.email);
}
