import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  sendEmailVerification,
  verifyBeforeUpdateEmail,
} from 'firebase/auth';
import { auth } from '@/firebase/firebaseConfig';
import { expectNewEmail, refreshUser, signOutHere } from '../session/session';
import { errorCode } from './authMessages';

/** Confirming an email address. Emails open a web page, so any device works. */

export const RESEND_AFTER_MS = 45_000;

/** When the last email was sent, for each account, while the app is open. */
const lastSent = new Map<string, number>();

/** How long to wait before another email makes sense. */
export function resendWait(uid: string, now = Date.now()): number {
  const sent = lastSent.get(uid);
  return sent === undefined ? 0 : Math.max(0, sent + RESEND_AFTER_MS - now);
}

function currentUser() {
  const user = auth.currentUser;
  // Firebase has not finished reading the saved session, or has no connection.
  if (!user)
    throw Object.assign(new Error('Not signed in yet'), {
      code: 'auth/network-request-failed',
    });
  return user;
}

export async function sendConfirmation(): Promise<void> {
  const user = currentUser();
  await sendEmailVerification(user);
  lastSent.set(user.uid, Date.now());
}

/** Sends the link to another address and uses that one once it is confirmed. */
export async function sendToNewAddress(
  email: string,
  password?: string,
): Promise<void> {
  const user = currentUser();
  if (password && user.email) {
    await reauthenticateWithCredential(
      user,
      EmailAuthProvider.credential(user.email, password),
    );
  }
  await verifyBeforeUpdateEmail(user, email);
  lastSent.set(user.uid, Date.now());
  // Confirming a new address signs the account out everywhere, so the sign-in
  // page has to know why.
  expectNewEmail(email);
}

/** Asks the server whether the address has been confirmed in the meantime. */
export async function checkConfirmation(): Promise<boolean> {
  const user = auth.currentUser;
  if (!user) return false;
  try {
    await user.reload();
  } catch (error) {
    if (errorCode(error) === 'auth/user-not-found')
      await signOutHere({ kind: 'ended' }, { isAccountGone: true });
    return false;
  }
  if (!user.emailVerified) return false;
  // The server reads this from the token, which would otherwise be an hour old.
  await user.getIdToken(true).catch(() => {});
  refreshUser();
  return true;
}
