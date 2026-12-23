import { getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { Filter, getFirestore, type Query } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import * as logger from 'firebase-functions/logger';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import {
  callableOptions,
  callerOf,
  closeAccount,
  countCall,
  perHour,
  reopenAccount,
} from './caller';

async function deleteAll(query: Query): Promise<void> {
  const db = getFirestore();
  for (;;) {
    const { docs } = await query.limit(400).get();
    if (docs.length === 0) return;
    const batch = db.batch();
    docs.forEach((found) => batch.delete(found.ref));
    await batch.commit();
  }
}

/** Deleting twice, for example from two phones, is not a problem. */
function nullIfGone(error: { code?: string }): null {
  if (error.code === 'auth/user-not-found') return null;
  throw error;
}

/** The project's bucket has one of two names, depending on its age. */
async function deletePictures(uid: string): Promise<void> {
  const project = getApp().options.projectId ?? process.env.GCLOUD_PROJECT;
  const buckets = new Set([
    getApp().options.storageBucket,
    `${project}.firebasestorage.app`,
    `${project}.appspot.com`,
  ]);
  for (const name of buckets) {
    if (!name) continue;
    try {
      await getStorage()
        .bucket(name)
        .deleteFiles({ prefix: `profilePictures/${uid}/` });
    } catch (error) {
      // There is no bucket with this name.
      if (Number((error as { code?: unknown }).code) !== 404) throw error;
    }
  }
}

/**
 * Deletes an account and everything that belongs to it: profile, study
 * history, invitations in both directions, pictures, and the sign-in itself.
 *
 * The sign-in goes last. If something fails before that, the person is still
 * there and can try again, and what is gone already does not matter.
 */
export const deleteMyAccountAndData = onCall(
  { ...callableOptions, timeoutSeconds: 300 },
  async (request) => {
    // Also open to people who never confirmed their address.
    const caller = callerOf(request);
    const { uid } = caller;
    await countCall(caller, [perHour('delete', uid, 5)], {
      evenIfDeleted: true,
    });

    const db = getFirestore();
    const invitations = db.collection('invitations');
    try {
      const user = await getAuth().getUser(uid).catch(nullIfGone);
      await closeAccount(uid);

      await deleteAll(
        db.collection('study_history').where('userId', '==', uid),
      );
      await deleteAll(
        invitations.where(
          Filter.or(
            Filter.where('senderUid', '==', uid),
            Filter.where('receiverUid', '==', uid),
          ),
        ),
      );
      // Invitations name an address. It only counts when it is really theirs.
      if (user?.email && user.emailVerified) {
        const addresses = [...new Set([user.email, user.email.toLowerCase()])];
        await deleteAll(
          invitations.where(
            Filter.or(
              Filter.where('senderEmail', 'in', addresses),
              Filter.where('receiverEmail', 'in', addresses),
            ),
          ),
        );
      }
      await db.collection('_push_receipts').doc(uid).delete();
      await db.recursiveDelete(db.collection('users').doc(uid));
      await deletePictures(uid);
      await getAuth().deleteUser(uid).catch(nullIfGone);
      return { success: true };
    } catch (error) {
      // The account is still there, so it must keep working.
      await reopenAccount(uid).catch(() => {});
      logger.error('Deleting an account failed', {
        uid,
        code: (error as { code?: unknown }).code,
        message: (error as Error).message,
      });
      throw new HttpsError('internal', 'The account was not deleted.');
    }
  },
);
