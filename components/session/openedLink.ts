import { explainWaitingLink, getSession } from './session';
import { shouldWaitForAccount, type Stage } from './stage';

/**
 * A link or notification that was opened before the person could go there.
 * It is kept in memory only, until they have signed in or closed the app.
 */
type HeldLink = { path: string; onlyFor?: string };
let held: HeldLink | null = null;

/**
 * Remembers where to go later. Returns whether it has to wait.
 * `onlyFor` is the account it was sent to, when that is known.
 */
export function holdLink(
  path: string,
  stage: Stage,
  onlyFor?: string,
): boolean {
  if (!shouldWaitForAccount(path, stage)) return false;
  held = { path, onlyFor };
  return true;
}

/**
 * Where a link or notification leads right now: to its own page, to sign in, or
 * nowhere (null) when the page that is open already is the next step.
 */
export function whereToOpen(path: string, onlyFor?: string): string | null {
  const { stage } = getSession();
  if (!holdLink(path, stage, onlyFor)) return path;
  if (stage === 'signedOut' || stage === 'guest') explainWaitingLink();
  // Someone trying the timer has to be shown where to sign in.
  return stage === 'guest' ? '/signin' : null;
}

/** For the first thing someone picked. An invitation they came for goes first. */
export function openWhenReady(path: string): void {
  held ??= { path };
}

/** Hands over the link once. Nobody else gets to open it. */
export function takeHeldLink(uid: string): string | null {
  const link = held;
  held = null;
  return link && (!link.onlyFor || link.onlyFor === uid) ? link.path : null;
}
