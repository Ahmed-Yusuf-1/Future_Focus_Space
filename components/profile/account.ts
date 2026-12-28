import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updatePassword,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import {
  auth,
  db,
  storage,
  storageAppspotFallback,
} from '@/firebase/firebaseConfig';
import { errorCode, NO_CONNECTION, problemFor } from '../auth/authMessages';
import { cleanName } from '../auth/fields';
import { deleteReplacedPicture } from '../profilePicture';
import { refreshUser } from '../session/session';

/**
 * Changes to the account. Each returns what went wrong, or null. Changing the
 * email address is in auth/verification.ts, because the new one has to be
 * confirmed.
 */

/** For a moment after the start, and without a connection for longer. */
const NOT_YET = 'We are still connecting. Please try again in a moment.';

/** Not waited for: without a connection it is sent as soon as there is one. */
function tellServer(user: User, changed: Record<string, unknown>) {
  setDoc(
    doc(db, 'users', user.uid),
    { ...changed, updatedAt: serverTimestamp() },
    { merge: true },
  ).catch((error) =>
    console.warn('The profile on the server is older', errorCode(error)),
  );
}

export async function changeName(name: string): Promise<string | null> {
  const user = auth.currentUser;
  if (!user) return NOT_YET;
  const displayName = cleanName(name);
  try {
    await updateProfile(user, { displayName });
  } catch (error) {
    return problemFor(error).text;
  }
  refreshUser();
  tellServer(user, { displayName });
  return null;
}

/**
 * Reads the account again, after something may have happened to it elsewhere.
 * If a new address was confirmed, Firebase signs out here, and the sign-in page
 * says why.
 */
export async function lookAgain(): Promise<void> {
  try {
    await auth.currentUser?.reload();
  } catch (error) {
    console.warn('The account could not be read', errorCode(error));
  }
  refreshUser();
}

/** With a file on this phone, or null to have no picture. */
export async function changePicture(
  file: { uri: string; type?: string } | null,
): Promise<string | null> {
  const user = auth.currentUser;
  if (!user) return NOT_YET;
  const before = user.photoURL;
  try {
    const photoURL = file ? await upload(user.uid, file) : '';
    // An empty text removes it, null would leave it as it is.
    await updateProfile(user, { photoURL });
    tellServer(user, { photoURL: photoURL || null });
  } catch (error) {
    return pictureProblem(errorCode(error));
  }
  refreshUser();
  void deleteReplacedPicture(user.uid, before);
  return null;
}

function pictureProblem(code: string): string {
  if (code === 'storage/unauthorized')
    // The rules take pictures up to 10 MB.
    return 'This picture is too large or of an unknown kind. Please choose another one.';
  if (code === 'auth/network-request-failed' || code.startsWith('storage/'))
    return NO_CONNECTION;
  return 'The picture was not saved. Please try again.';
}

async function upload(
  uid: string,
  { uri, type }: { uri: string; type?: string },
): Promise<string> {
  const picture = await readFile(uri);
  const contentType = picture.type || type || 'image/jpeg';
  const kind = contentType.split('/')[1].replace('jpeg', 'jpg');
  const path = `profilePictures/${uid}/${Date.now()}.${kind}`;
  const to = async (place: typeof storage) => {
    // Without a connection it would go on trying for ten minutes.
    place.maxUploadRetryTime = 30_000;
    const target = ref(place, path);
    await uploadBytes(target, picture, { contentType });
    return getDownloadURL(target);
  };
  try {
    return await to(storage);
  } catch (error) {
    if (errorCode(error) !== 'storage/unknown' || !storageAppspotFallback)
      throw error;
    return to(storageAppspotFallback);
  }
}

/** `fetch` cannot read files of the phone on Android. */
const readFile = (uri: string) =>
  new Promise<Blob>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.onload = () => resolve(request.response);
    request.onerror = () => reject(new Error('The picture cannot be read'));
    request.responseType = 'blob';
    request.open('GET', uri, true);
    request.send(null);
  });

export type PasswordProblem = { field: 'current' | 'new'; text: string };

export async function changePassword(
  current: string,
  next: string,
): Promise<PasswordProblem | null> {
  const user = auth.currentUser;
  if (!user?.email) return { field: 'new', text: NOT_YET };
  try {
    await reauthenticateWithCredential(
      user,
      EmailAuthProvider.credential(user.email, current),
    );
  } catch (error) {
    const { field, text } = problemFor(error);
    return {
      field: 'current',
      text: field === 'password' ? 'This is not your current password.' : text,
    };
  }
  try {
    await updatePassword(user, next);
    return null;
  } catch (error) {
    return { field: 'new', text: problemFor(error).text };
  }
}
