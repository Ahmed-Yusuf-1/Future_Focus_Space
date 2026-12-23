import { errorCode, NO_CONNECTION } from '../auth/authMessages';

/** What the server says when a limit is reached or the AI refuses. */
const REASONS: Record<string, string> = {
  minute: 'That was a lot at once. Please try again in a minute.',
  hour: 'That was a lot of tries. Please try again in an hour.',
  day: 'You have reached the limit for today. Please try again tomorrow.',
  everyone:
    'The AI has reached its limit for today. Please try again tomorrow.',
  refused: 'The AI does not want to answer this. Please try other words.',
};

const CODES: Record<string, string> = {
  unavailable: NO_CONNECTION,
  'functions/unavailable': NO_CONNECTION,
  'functions/deadline-exceeded':
    'That took too long. Check your internet and try again.',
  'functions/resource-exhausted':
    'A lot of people are here right now. Please try again in a minute.',
  'functions/failed-precondition':
    'Confirm your email address first. The link is in your inbox.',
  'functions/unauthenticated':
    'We could not confirm that this is you. Update the app, or sign out and in again.',
};

/**
 * Says what went wrong with a call to the server or the database, in words
 * that help. `otherwise` is for everything a person can do nothing about.
 */
export function explainServerProblem(
  error: unknown,
  otherwise: string,
  offline = NO_CONNECTION,
): string {
  const { message, details } = (error ?? {}) as {
    message?: unknown;
    details?: { reason?: unknown } | null;
  };
  const reason = REASONS[String(details?.reason)];
  if (reason) return reason;

  const code = errorCode(error);
  // Without a connection Firebase reports an "internal" error with status 0.
  const neverArrived =
    code === 'functions/internal' && String(message).endsWith('[0]');
  const text = neverArrived ? NO_CONNECTION : (CODES[code] ?? otherwise);
  return text === NO_CONNECTION ? offline : text;
}
