import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  Timestamp,
  where,
} from 'firebase/firestore';
import { db } from '@/firebase/firebaseConfig';
import { errorCode } from './auth/authMessages';
import { explainServerProblem } from './server/serverProblem';

/** A session that one person invites another to. The server creates it. */
export type Invitation = {
  id: string;
  senderEmail: string;
  receiverEmail: string;
  senderName?: string;
  receiverName?: string;
  status:
    | 'pending'
    | 'accepted'
    | 'rejected'
    | 'started'
    | 'paused'
    | 'left'
    | 'finished';
  /** Milliseconds. */
  createdAt: number;
  expiresAt?: Timestamp;
};

export const INVITATION_CLOSED =
  'This invitation is no longer open, or it is for another email address.';

/** Older invitations have no end date. They last as long as new ones do. */
const LASTS_MS = 24 * 60 * 60 * 1000;

/** Whether someone can still say yes to it. */
export function isOpen(invitation: Invitation, now = Date.now()): boolean {
  const end =
    invitation.expiresAt?.toMillis() ?? invitation.createdAt + LASTS_MS;
  return invitation.status === 'pending' && now < end;
}

/** Follows the invitations that wait for an answer from this address. */
export function watchInvitations(
  email: string,
  onChange: (open: Invitation[]) => void,
  onError: (error: unknown) => void,
): () => void {
  const waiting = query(
    collection(db, 'invitations'),
    where('receiverEmail', '==', email),
    where('status', '==', 'pending'),
  );
  return onSnapshot(
    waiting,
    ({ docs }) => {
      const all = docs.map(
        (found) => ({ ...found.data(), id: found.id }) as Invitation,
      );
      onChange(all.filter((invitation) => isOpen(invitation)));
    },
    onError,
  );
}

/**
 * Opens one invitation, for example from a notification. Has a problem when
 * nothing can come of it, and neither when it is running already.
 */
export async function openInvitation(
  id: string,
  email: string,
): Promise<{ invitation?: Invitation; problem?: string }> {
  try {
    const found = await getDoc(doc(db, 'invitations', id));
    if (!found.exists()) return { problem: INVITATION_CLOSED };
    const invitation = { ...found.data(), id } as Invitation;
    // Their own, sent to somebody else.
    if (invitation.receiverEmail !== email) return {};
    if (isOpen(invitation)) return { invitation };
    const isRunning = ['accepted', 'started', 'paused'].includes(
      invitation.status,
    );
    return isRunning ? {} : { problem: INVITATION_CLOSED };
  } catch (error) {
    // The database does not say whether it is gone or somebody else's.
    if (errorCode(error) === 'permission-denied')
      return { problem: INVITATION_CLOSED };
    return {
      problem: explainServerProblem(error, 'The invitation did not open.'),
    };
  }
}
