import { createHash } from 'node:crypto';
import { getAuth } from 'firebase-admin/auth';
import { Timestamp, getFirestore } from 'firebase-admin/firestore';
import * as logger from 'firebase-functions/logger';
import {
  HttpsError,
  type CallableOptions,
  type CallableRequest,
} from 'firebase-functions/v2/https';

/**
 * On unless someone turned it off on purpose. Without it, anything that can
 * reach the internet can call these functions, not only the app.
 */
const enforceAppCheck = process.env.ENFORCE_APP_CHECK !== 'false';
if (!enforceAppCheck) logger.warn('App Check is off: ENFORCE_APP_CHECK=false');

export const callableOptions: CallableOptions = {
  enforceAppCheck,
  // The most that can run, and cost money, at the same time.
  maxInstances: 10,
  timeoutSeconds: 60,
};

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export type Limit = {
  name: string;
  /** Who shares this limit: one person, or everybody. */
  who: string;
  max: number;
  seconds: number;
  /** Tells the app which words fit. */
  reason: 'minute' | 'hour' | 'day' | 'everyone';
};

export const perMinute = (name: string, who: string, max: number): Limit => ({
  name: `${name}:minute`,
  who,
  max,
  seconds: MINUTE,
  reason: 'minute',
});
export const perHour = (name: string, who: string, max: number): Limit => ({
  name: `${name}:hour`,
  who,
  max,
  seconds: HOUR,
  reason: 'hour',
});
export const perDay = (name: string, who: string, max: number): Limit => ({
  name: `${name}:day`,
  who,
  max,
  seconds: DAY,
  reason: 'day',
});
export const perDayForAll = (name: string, max: number): Limit => ({
  name: `${name}:everyone`,
  who: 'everyone',
  max,
  seconds: DAY,
  reason: 'everyone',
});

export type Caller = { uid: string; email: string };

/** The signed-in person behind a call. */
export function callerOf(request: CallableRequest): Caller {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in first.');
  const { uid, token } = request.auth;
  return { uid, email: String(token.email ?? '').toLowerCase() };
}

/**
 * Like callerOf, but only with a confirmed address. Otherwise anyone could act
 * in the name of an address that is not theirs, and make accounts without end.
 */
export async function confirmedCallerOf(
  request: CallableRequest,
): Promise<Caller> {
  const caller = callerOf(request);
  if (caller.email && request.auth?.token.email_verified === true)
    return caller;
  // App versions up to 1.0.4 keep a sign-in from before the address was
  // confirmed for up to an hour. The account itself knows better.
  const account = await getAuth()
    .getUser(caller.uid)
    .catch(() => null);
  if (!account?.email || !account.emailVerified || account.disabled)
    throw new HttpsError(
      'failed-precondition',
      'Confirm your email address first.',
    );
  return { uid: caller.uid, email: account.email.toLowerCase() };
}

/** An account that is gone keeps a valid sign-in for up to an hour. */
const deletedAccount = (uid: string) =>
  getFirestore().collection('_deleted_accounts').doc(uid);

/**
 * From now on, a phone that is still signed in cannot bring this account's data
 * back. Ends by itself, so a deletion that broke off locks nobody out for long.
 */
export async function closeAccount(uid: string): Promise<void> {
  const twoHours = Date.now() + 2 * HOUR * 1000;
  await deletedAccount(uid).set({
    expiresAt: Timestamp.fromMillis(twoHours),
  });
}

export async function reopenAccount(uid: string): Promise<void> {
  await deletedAccount(uid).delete();
}

/**
 * Counts this call against every limit, or refuses it and counts nothing. The
 * records hold no name, address or id, only a hash, and delete themselves.
 */
export async function countCall(
  caller: Caller,
  limits: Limit[],
  { evenIfDeleted = false } = {},
): Promise<void> {
  const db = getFirestore();
  const now = Date.now();
  const counters = limits.map((limit) => {
    const window = Math.floor(now / (limit.seconds * 1000));
    const id = createHash('sha256')
      .update(`${limit.name}:${limit.who}:${window}`)
      .digest('hex');
    return {
      ...limit,
      ref: db.collection('_rate_limits').doc(id),
      expiresAt: Timestamp.fromMillis((window + 1) * limit.seconds * 1000),
    };
  });

  await db.runTransaction(async (transaction) => {
    const [deleted, ...counts] = await transaction.getAll(
      deletedAccount(caller.uid),
      ...counters.map(({ ref }) => ref),
    );
    const closedUntil: Timestamp | undefined = deleted.get('expiresAt');
    if (!evenIfDeleted && closedUntil && closedUntil.toMillis() > now)
      throw new HttpsError('unauthenticated', 'This account was deleted.');

    const used = counts.map((count) => Number(count.get('count') ?? 0));
    const full = counters.find(({ max }, i) => used[i] >= max);
    if (full) {
      if (full.reason === 'everyone')
        logger.error('The daily limit for everybody is used up', {
          limit: full.name,
          max: full.max,
        });
      throw new HttpsError('resource-exhausted', 'Too many requests.', {
        reason: full.reason,
      });
    }
    counters.forEach(({ ref, name, expiresAt }, i) =>
      transaction.set(ref, { name, count: used[i] + 1, expiresAt }),
    );
  });
}
