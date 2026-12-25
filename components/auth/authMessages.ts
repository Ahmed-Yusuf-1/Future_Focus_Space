/**
 * Turns what Firebase and Google report into something a person can act on,
 * and says which field it is about.
 */

export type AuthField = 'email' | 'password' | 'form';
export type AuthProblem = {
  field: AuthField;
  text: string;
  /** Somebody already has an account with this email. */
  isTaken?: boolean;
};

export const NO_CONNECTION =
  'No connection. Check your internet and try again.';
export const UNKNOWN = 'Something went wrong. Please try again in a moment.';

export function errorCode(error: unknown): string {
  const code = (error as { code?: unknown } | null | undefined)?.code;
  return typeof code === 'string' || typeof code === 'number'
    ? String(code)
    : '';
}

const PROBLEMS: Record<string, AuthProblem> = {
  'auth/network-request-failed': { field: 'form', text: NO_CONNECTION },
  'auth/timeout': { field: 'form', text: NO_CONNECTION },
  'auth/too-many-requests': {
    field: 'form',
    text: 'Too many tries. Wait a few minutes, then try again.',
  },
  'auth/invalid-email': {
    field: 'email',
    text: 'Check this address. It should look like name@example.com.',
  },
  'auth/user-disabled': {
    field: 'form',
    text: 'This account has been closed. Write to us if you think that is a mistake.',
  },
  'auth/email-already-in-use': {
    field: 'email',
    text: 'This email already has an account. Sign in with your password, or with Google if you used it before.',
    isTaken: true,
  },
  'auth/weak-password': {
    field: 'password',
    text: 'Choose a stronger password.',
  },
  'auth/password-does-not-meet-requirements': {
    field: 'password',
    text: 'Choose a stronger password.',
  },
  'auth/account-exists-with-different-credential': {
    field: 'form',
    text: 'You already have an account with this email. Sign in with your password.',
  },
  'auth/requires-recent-login': {
    field: 'password',
    text: 'Enter your password again to confirm that it is you.',
  },
};

// Firebase answers these the same way on purpose, so that nobody can find out
// who has an account. The message must not guess either.
const NO_MATCH = [
  'auth/invalid-credential',
  'auth/invalid-login-credentials',
  'auth/wrong-password',
  'auth/user-not-found',
];

export function problemFor(error: unknown): AuthProblem {
  const code = errorCode(error);
  if (NO_MATCH.includes(code)) {
    return {
      field: 'password',
      text: 'That email and password do not match. If you joined with Google, use the Google button.',
    };
  }
  return PROBLEMS[code] ?? { field: 'form', text: UNKNOWN };
}
