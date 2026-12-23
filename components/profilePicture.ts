import { deleteObject, ref } from 'firebase/storage';
import { storage } from '@/firebase/firebaseConfig';

/**
 * Deletes an uploaded picture that is no longer the profile picture. Its link
 * would otherwise keep working. Does nothing for pictures from elsewhere, such
 * as the one from Google.
 */
export async function deleteReplacedPicture(
  uid: string,
  url: string | null | undefined,
): Promise<void> {
  if (!url) return;
  try {
    const picture = ref(storage, url);
    if (picture.fullPath.startsWith(`profilePictures/${uid}/`))
      await deleteObject(picture);
  } catch {
    // Not a link to our storage, or no connection. The new picture is saved
    // either way, and deleting the account deletes every picture.
  }
}
