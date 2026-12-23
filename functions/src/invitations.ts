import { getAuth } from 'firebase-admin/auth';
import { Timestamp, getFirestore } from 'firebase-admin/firestore';
import { Expo } from 'expo-server-sdk';
import * as logger from 'firebase-functions/logger';
import { onDocumentCreated } from 'firebase-functions/v2/firestore';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import {
  callableOptions,
  confirmedCallerOf,
  countCall,
  perDay,
  perHour,
  perMinute,
} from './caller';

/** The app creates a notification channel with this name. */
const INVITE_CHANNEL = 'focus-alerts-invites';

/** After this an invitation can no longer be accepted, and is deleted. */
const INVITATION_LASTS_MS = 24 * 60 * 60 * 1000;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * A name that shows up on somebody else's phone: letters, digits and what
 * belongs in names, so that it cannot carry a link or a message.
 */
export function nameForOthers(value: unknown): string {
  const name = (typeof value === 'string' ? value : '')
    .replace(/[^\p{L}\p{M}\p{N} '’.-]+/gu, ' ')
    // "J. R. Smith" keeps its dots, "visit.example" does not.
    .replace(/\.(?=\S)/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 40)
    .trim();
  return name || 'A Friend';
}

/**
 * Invites someone to a shared session by email.
 *
 * The answer is the same whether or not the address has an account. Otherwise
 * anyone could find out who uses the app. The invitation holds nothing that
 * the sender did not type, for the same reason.
 */
export const createPomodoroInvite = onCall(callableOptions, async (request) => {
  const caller = await confirmedCallerOf(request);
  const receiverEmail = String(request.data?.receiverEmail ?? '')
    .trim()
    .toLowerCase();
  if (receiverEmail.length > 320 || !EMAIL.test(receiverEmail))
    throw new HttpsError('invalid-argument', 'This is not an email address.');
  if (receiverEmail === caller.email)
    throw new HttpsError('invalid-argument', 'You cannot invite yourself.');

  await countCall(caller, [
    perMinute('invite', caller.uid, 5),
    perDay('invite', caller.uid, 40),
    // Every invitation makes a sound on somebody's phone.
    perHour('invite-one', `${caller.uid}>${receiverEmail}`, 6),
  ]);

  const now = Date.now();
  const invitation = await getFirestore()
    .collection('invitations')
    .add({
      senderEmail: caller.email,
      senderUid: caller.uid,
      senderName: nameForOthers(request.data?.senderName),
      receiverEmail,
      status: 'pending',
      createdAt: now,
      expiresAt: Timestamp.fromMillis(now + INVITATION_LASTS_MS),
    });
  return { inviteId: invitation.id };
});

/** The account that owns this address, if there is one and it is confirmed. */
async function ownerOf(email: string): Promise<string | null> {
  try {
    const user = await getAuth().getUserByEmail(email);
    return user.emailVerified && !user.disabled ? user.uid : null;
  } catch (error) {
    if ((error as { code?: string }).code === 'auth/user-not-found')
      return null;
    throw error;
  }
}

/**
 * The phone to notify. A phone that was handed on without a connection can
 * still be registered for the person before: it belongs to whoever used the
 * app on it last.
 */
async function phoneOf(uid: string): Promise<string | null> {
  const users = getFirestore().collection('users');
  const token = (await users.doc(uid).get()).get('pushToken');
  if (!Expo.isExpoPushToken(token)) return null;
  const { docs } = await users.where('pushToken', '==', token).limit(20).get();
  const lastActive = (id: string) =>
    Number(docs.find((user) => user.id === id)?.get('lastActive')) || 0;
  const isNewest = docs.every(({ id }) => lastActive(id) <= lastActive(uid));
  if (isNewest) return token;
  await forgetPhone(uid, token);
  return null;
}

/** Unless the person has registered another phone in the meantime. */
async function forgetPhone(uid: string, token: string): Promise<void> {
  const db = getFirestore();
  const user = db.collection('users').doc(uid);
  await db.runTransaction(async (transaction) => {
    const now = await transaction.get(user);
    if (now.get('pushToken') === token)
      transaction.update(user, { pushToken: null });
    // The same phone may come back, and starts without a past then.
    transaction.delete(lastReceipt(uid));
  });
}

const lastReceipt = (uid: string) =>
  getFirestore().collection('_push_receipts').doc(uid);

/**
 * Whether Google or Apple said that the app is gone from this phone. They only
 * say so some minutes after a message, so the answer to the last message is
 * read before the next one.
 */
async function isGone(
  expo: Expo,
  uid: string,
  token: string,
): Promise<boolean> {
  const last = await lastReceipt(uid).get();
  if (last.get('token') !== token) return false;
  const id = String(last.get('receiptId'));
  const receipt = (await expo.getPushNotificationReceiptsAsync([id]))[id];
  return (
    receipt?.status === 'error' &&
    receipt.details?.error === 'DeviceNotRegistered'
  );
}

/** Tells the invited person's phone about a new invitation. */
export const sendInviteNotification = onDocumentCreated(
  'invitations/{inviteId}',
  async (event) => {
    const invitation = event.data;
    if (!invitation) return;
    const { inviteId } = event.params;

    const uid = await ownerOf(String(invitation.get('receiverEmail') ?? ''));
    const token = uid && (await phoneOf(uid));
    if (!uid || !token) return;

    const expo = new Expo();
    // Not knowing this must not stop the message.
    if (await isGone(expo, uid, token).catch(() => false)) {
      await forgetPhone(uid, token);
      return;
    }

    const [ticket] = await expo.sendPushNotificationsAsync([
      {
        to: token,
        sound: 'default',
        channelId: INVITE_CHANNEL,
        priority: 'high',
        // Not worth waking a phone for hours later.
        ttl: 60 * 60,
        title: 'New Invitation! 📬',
        body: `${nameForOthers(invitation.get('senderName'))} wants to focus with you!`,
        data: { inviteId, recipientUid: uid },
      },
    ]);

    if (ticket.status === 'ok') {
      await lastReceipt(uid).set({
        token,
        receiptId: ticket.id,
        // Expo keeps them for a day.
        expiresAt: Timestamp.fromMillis(Date.now() + 24 * 60 * 60 * 1000),
      });
      return;
    }
    const reason = ticket.details?.error;
    logger.warn('The push service refused a message', { inviteId, reason });
    if (reason === 'DeviceNotRegistered') await forgetPhone(uid, token);
  },
);
