import { existsSync } from 'node:fs';
import { join } from 'node:path';
import {
  homeFor,
  isOnboardingDue,
  openScreens,
  pathTo,
  shouldWaitForAccount,
  stageFor,
} from '../session/stage';

const person = {
  uid: 'u1',
  email: 'sam@example.test',
  displayName: 'Sam',
  photoURL: null,
  emailVerified: true,
  providers: ['password'],
  createdAt: 1000,
  lastSignInAt: 2000,
};
const stage = (state) =>
  stageFor({ user: null, isGuest: false, onboardingDue: false, ...state });

describe('where someone lands', () => {
  // One row for each situation in Target 1 of plan.md that depends on routing.
  it.each([
    ['first launch, signed out', {}, 'signin'],
    ['returning, signed in', { user: person }, '(tabs)'],
    ['trying the timer without an account', { isGuest: true }, 'pomodoro'],
    [
      'closed before the email was confirmed',
      { user: { ...person, emailVerified: false }, onboardingDue: true },
      'verify-email',
    ],
    [
      'closed during onboarding',
      { user: person, onboardingDue: true },
      'onboarding',
    ],
    [
      'a Google account, which has nothing to confirm',
      { user: { ...person, emailVerified: false, providers: ['google.com'] } },
      '(tabs)',
    ],
    ['account closed elsewhere while signed in', { user: null }, 'signin'],
    [
      'signed in after trying the timer',
      { user: person, isGuest: true },
      '(tabs)',
    ],
  ])('%s', (_situation, state, home) => {
    expect(homeFor(stage(state))).toBe(home);
  });

  it('returns to a half-filled sign-up form', () => {
    expect(homeFor('signedOut', { hasSignUpDraft: true })).toBe('signup');
    expect(homeFor('guest', { hasSignUpDraft: true })).toBe('pomodoro');
  });
});

describe('which screens are open', () => {
  const GROUP = {
    signin: 'entry',
    signup: 'entry',
    'verify-email': 'verifyEmail',
    onboarding: 'onboarding',
    pomodoro: 'timer',
    '(tabs)': 'app',
  };

  // A closed home would send the router round in circles.
  it.each(['signedOut', 'guest', 'verifyEmail', 'onboarding', 'ready'])(
    'the home of %s is open',
    (name) => {
      expect(openScreens(name)[GROUP[homeFor(name)]]).toBe(true);
    },
  );

  it.each(['signedOut', 'guest', 'verifyEmail', 'onboarding', 'ready'])(
    'the address of the home of %s is a real screen',
    (name) => {
      const file = join(process.cwd(), 'app', `${pathTo(homeFor(name))}.tsx`);
      expect(existsSync(file)).toBe(true);
    },
  );

  it('opens the app only for a finished account', () => {
    const allowed = [
      'signedOut',
      'guest',
      'verifyEmail',
      'onboarding',
      'ready',
    ].filter((name) => openScreens(name).app);
    expect(allowed).toEqual(['ready']);
  });
});

describe('onboarding', () => {
  const isNew = { ...person, lastSignInAt: 1000 };

  it('is for new accounts, once', () => {
    expect(isOnboardingDue(isNew, { seen: false, forced: false })).toBe(true);
    expect(isOnboardingDue(isNew, { seen: true, forced: false })).toBe(false);
  });

  it('skips someone who signs in on a new phone', () => {
    expect(isOnboardingDue(person, { seen: false, forced: false })).toBe(false);
  });

  it('stays due until it is finished, also after signing in again', () => {
    expect(isOnboardingDue(person, { seen: false, forced: true })).toBe(true);
  });

  it('is not guessed when the dates are unknown', () => {
    const unknown = { ...person, createdAt: null, lastSignInAt: null };
    expect(isOnboardingDue(unknown, { seen: false, forced: false })).toBe(
      false,
    );
  });
});

describe('links that need an account', () => {
  it.each([
    ['focus-space://pomodoro?invite=abc', true],
    ['focus-space:///pomodoro?invite=abc', true],
    ['/pomodoro?invite=abc', true],
    ['/(tabs)/calender', true],
    ['focus-space://activeRecall', true],
    ['focus-space://pomodoro', false],
    ['/pomodoro?invite=', false],
    ['focus-space://', false],
    ['focus-space:///', false],
    ['/signin', false],
    ['/', false],
  ])('%s', (path, waits) => {
    expect(shouldWaitForAccount(path, 'signedOut')).toBe(waits);
    expect(shouldWaitForAccount(path, 'verifyEmail')).toBe(waits);
    expect(shouldWaitForAccount(path, 'ready')).toBe(false);
  });
});
