import AsyncStorage from '@react-native-async-storage/async-storage';
import { fromSavedUser, type SessionUser } from './sessionUser';
import { isOnboardingDue } from './stage';

/**
 * Everything the first screen depends on, read from the phone in one go.
 *
 * Firebase asks its server about the saved user before it reports one, which
 * takes as long as the connection is slow. Reading the same saved user here
 * means a person who was signed in goes straight to Home, with or without a
 * connection, while Firebase checks in the background.
 */

export const THEME_KEY = '@focus_space_dark_mode';
const GUEST_KEY = 'guestMode';
const SIGN_UP_DRAFT_KEY = 'signUpDraft';
const SIGN_UP_DRAFT_LIFETIME_MS = 24 * 60 * 60 * 1000;

const onboardingSeenKey = (uid: string) => `onboardingSeen:${uid}`;
const onboardingForcedKey = (uid: string) => `forceOnboarding:${uid}`;

/** Where Firebase stores the signed-in user of the default app. */
export const savedUserKey = (apiKey: string) =>
  `firebase:authUser:${apiKey}:[DEFAULT]`;

export type SignUpDraft = { name: string; email: string };

export type SavedLaunch = {
  /** The stored theme choice, or null when it follows the phone. */
  theme: string | null;
  user: SessionUser | null;
  onboardingDue: boolean;
  /** Chose to try the timer, and has not finished signing in since. */
  isGuest: boolean;
  signUpDraft: SignUpDraft | null;
};

export const EMPTY_LAUNCH: SavedLaunch = {
  theme: null,
  user: null,
  onboardingDue: false,
  isGuest: false,
  signUpDraft: null,
};

export async function readOnboardingDue(user: SessionUser): Promise<boolean> {
  const pairs = await AsyncStorage.multiGet([
    onboardingSeenKey(user.uid),
    onboardingForcedKey(user.uid),
  ]);
  return isOnboardingDue(user, {
    seen: pairs[0][1] === '1',
    forced: pairs[1][1] === '1',
  });
}

export async function readSavedLaunch(apiKey: string): Promise<SavedLaunch> {
  try {
    const pairs = await AsyncStorage.multiGet([
      THEME_KEY,
      savedUserKey(apiKey),
      GUEST_KEY,
      SIGN_UP_DRAFT_KEY,
    ]);
    const [theme, savedUser, guest, draft] = pairs.map(([, value]) => value);
    const user = fromSavedUser(savedUser);
    return {
      theme,
      user,
      onboardingDue: user ? await readOnboardingDue(user) : false,
      isGuest: guest === '1',
      signUpDraft: user ? null : parseDraft(draft),
    };
  } catch {
    // Storage that cannot be read must not keep the app closed.
    return EMPTY_LAUNCH;
  }
}

/** Keeps onboarding due after a second sign-in, until it has been finished. */
export async function markOnboardingDue(uid: string): Promise<void> {
  await AsyncStorage.setItem(onboardingForcedKey(uid), '1');
}

export async function markOnboardingSeen(uid: string): Promise<void> {
  await AsyncStorage.setItem(onboardingSeenKey(uid), '1');
  await AsyncStorage.removeItem(onboardingForcedKey(uid));
}

export async function saveGuestMode(isGuest: boolean): Promise<void> {
  if (isGuest) await AsyncStorage.setItem(GUEST_KEY, '1');
  else await AsyncStorage.removeItem(GUEST_KEY);
}

/** Forgets what is noted about an account that was deleted. */
export async function deleteKeysOf(
  uid: string,
  email: string | null,
): Promise<void> {
  const all = await AsyncStorage.getAllKeys();
  await AsyncStorage.multiRemove(
    all.filter(
      (key) =>
        key.endsWith(`:${uid}`) ||
        // The addresses they invited are kept under their own address.
        (email !== null && key.endsWith(`:${email.toLowerCase()}`)),
    ),
  );
}

function parseDraft(saved: string | null): SignUpDraft | null {
  if (!saved) return null;
  try {
    const draft = JSON.parse(saved) as Partial<SignUpDraft> & {
      savedAt?: number;
    };
    const age = Date.now() - Number(draft.savedAt);
    if (!(age >= 0 && age < SIGN_UP_DRAFT_LIFETIME_MS)) return null;
    const name = typeof draft.name === 'string' ? draft.name : '';
    const email = typeof draft.email === 'string' ? draft.email : '';
    return name || email ? { name, email } : null;
  } catch {
    return null;
  }
}

/** Remembers a half-filled sign-up form. Never the password. */
export async function saveSignUpDraft(
  draft: SignUpDraft | null,
): Promise<void> {
  if (draft && (draft.name.trim() || draft.email.trim())) {
    const { name, email } = draft;
    await AsyncStorage.setItem(
      SIGN_UP_DRAFT_KEY,
      JSON.stringify({ name, email, savedAt: Date.now() }),
    );
  } else {
    await AsyncStorage.removeItem(SIGN_UP_DRAFT_KEY);
  }
}
