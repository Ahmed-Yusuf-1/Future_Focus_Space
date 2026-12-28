import {
  addDoc,
  collection,
  getDocs,
  query,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db } from '@/firebase/firebaseConfig';
import {
  readWeaknessesHere,
  saveWeaknessesHere,
  topicKey,
} from './data/topics';
import { getSession } from './session/session';

/**
 * What someone found hard about a topic, so that the next quiz comes back to
 * it. Kept with their account, and on the phone for times without a connection.
 */

const MOST = 20;

const tidy = (weaknesses: unknown[]): string[] =>
  [...new Set(weaknesses.filter((name) => typeof name === 'string'))].slice(
    0,
    MOST,
  );

const entriesFor = (uid: string, key: string) =>
  getDocs(
    query(
      collection(db, 'study_history'),
      where('userId', '==', uid),
      where('topic', '==', key),
    ),
  );

export async function loadWeaknesses(topic: string): Promise<string[]> {
  const key = topicKey(topic);
  const onPhone = await readWeaknessesHere(key).catch((error) => {
    console.warn('Could not read what was hard before', error);
    return [];
  });
  const uid = getSession().user?.uid;
  if (!uid) return onPhone;
  try {
    const found = await entriesFor(uid, key);
    // Without a connection the answer is empty instead of an error.
    if (found.empty) return onPhone;
    return tidy(found.docs.flatMap((entry) => entry.get('weaknesses') ?? []));
  } catch (error) {
    console.warn('Could not load what was hard before', error);
    return onPhone;
  }
}

/** Replaces what was hard before, also with nothing. */
export async function saveWeaknesses(
  topic: string,
  found: string[],
): Promise<void> {
  const key = topicKey(topic);
  const weaknesses = tidy(found);
  const uid = getSession().user?.uid;
  await saveWeaknessesHere(key, weaknesses).catch((error) =>
    console.warn('Could not save what was hard on this phone', error),
  );
  if (!uid) return;
  try {
    const timestamp = Timestamp.now();
    const { docs } = await entriesFor(uid, key);
    if (docs.length > 0)
      await updateDoc(docs[0].ref, { weaknesses, timestamp });
    else
      await addDoc(collection(db, 'study_history'), {
        userId: uid,
        topic: key,
        weaknesses,
        timestamp,
      });
  } catch (error) {
    console.warn('Could not save what was hard', error);
  }
}
