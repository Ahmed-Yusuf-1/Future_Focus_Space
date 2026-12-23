import type { SessionUser } from './sessionUser';

/**
 * Where someone is on the way into the app.
 *
 * - `signedOut`: no account here.
 * - `guest`: no account, but chose to try the timer.
 * - `verifyEmail`: has an account whose email address is not confirmed.
 * - `onboarding`: a new account that has not picked a first thing to do.
 * - `ready`: everything is open.
 */
export type Stage =
  'signedOut' | 'guest' | 'verifyEmail' | 'onboarding' | 'ready';

/** Route names as they appear in `app/_layout.tsx`. */
export type HomeRoute =
  'signin' | 'signup' | 'pomodoro' | 'verify-email' | 'onboarding' | '(tabs)';

/** Google has already checked the address, so only passwords need it. */
export function needsEmailVerification(user: SessionUser): boolean {
  return !user.emailVerified && user.providers.includes('password');
}

/**
 * Onboarding is for new accounts. Someone who signs in on a new phone has
 * signed in before, so their first and last sign-in differ.
 */
export function isOnboardingDue(
  user: SessionUser,
  flags: { seen: boolean; forced: boolean },
): boolean {
  if (flags.forced) return true;
  if (flags.seen) return false;
  return user.createdAt !== null && user.createdAt === user.lastSignInAt;
}

export function stageFor(state: {
  user: SessionUser | null;
  isGuest: boolean;
  onboardingDue: boolean;
}): Stage {
  if (!state.user) return state.isGuest ? 'guest' : 'signedOut';
  if (needsEmailVerification(state.user)) return 'verifyEmail';
  if (state.onboardingDue) return 'onboarding';
  return 'ready';
}

/**
 * Which groups of screens can be opened at a stage. The root layout guards its
 * screens with this, so a screen can never be reached at the wrong moment.
 */
export function openScreens(stage: Stage) {
  return {
    /** Sign in, sign up and password reset. */
    entry: stage === 'signedOut' || stage === 'guest',
    verifyEmail: stage === 'verifyEmail',
    onboarding: stage === 'onboarding',
    /** The timer needs no account, only a decision to use it. */
    timer: stage !== 'signedOut',
    app: stage === 'ready',
  };
}

/** The screen each stage starts on. */
export function homeFor(
  stage: Stage,
  options: { hasSignUpDraft?: boolean } = {},
): HomeRoute {
  switch (stage) {
    case 'signedOut':
      return options.hasSignUpDraft ? 'signup' : 'signin';
    case 'guest':
      return 'pomodoro';
    case 'verifyEmail':
      return 'verify-email';
    case 'onboarding':
      return 'onboarding';
    case 'ready':
      return '(tabs)';
  }
}

/** The address of a home. The tabs have no page of their own, only tabs. */
export function pathTo(home: HomeRoute): string {
  return home === '(tabs)' ? '/(tabs)/main' : `/${home}`;
}

const SIGNED_OUT_SCREENS = ['signin', 'signup', 'forgot-password'];

/**
 * Whether a link that was opened now should wait until the person is signed in.
 * An invitation always needs an account, although the timer itself does not.
 */
export function shouldWaitForAccount(path: string, stage: Stage): boolean {
  if (stage === 'ready') return false;
  const [route, query = ''] = path
    .replace(/^[a-z][\w+.-]*:\/\/+/i, '')
    .replace(/^\/+/, '')
    .split('?');
  const segments = route
    .split('/')
    .filter((part) => part && !/^\(.*\)$/.test(part));
  const screen = segments[0];
  if (!screen || screen === 'index') return false;
  if (
    SIGNED_OUT_SCREENS.includes(screen) ||
    screen === 'verify-email' ||
    screen === 'onboarding'
  ) {
    return false;
  }
  if (screen === 'pomodoro') return /(^|&)invite=[^&]/.test(query);
  return true;
}
