import AsyncStorage from '@react-native-async-storage/async-storage';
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
import { getSession } from './session/session';

/**
 * What someone found hard about a topic, so that the next quiz comes back to
 * it. Kept with their account, and on the phone for times without a connection.
 */

const PHONE_KEY = 'activeRecallWeaknessesCacheV1';
const MOST = 20;

type OnPhone = Record<string, { weaknesses: string[]; updatedAt: number }>;

/** One entry for "Cells" and "cells ". */
export const topicKey = (topic: string) => topic.trim().toLowerCase();

const tidy = (weaknesses: unknown[]): string[] =>
  [...new Set(weaknesses.filter((name) => typeof name === 'string'))].slice(
    0,
    MOST,
  );

async function readPhone(): Promise<OnPhone> {
  try {
    const saved = await AsyncStorage.getItem(PHONE_KEY);
    return (saved && (JSON.parse(saved) as OnPhone)) || {};
  } catch {
    return {};
  }
}

async function saveOnPhone(key: string, weaknesses: string[]): Promise<void> {
  const all = await readPhone();
  all[key] = { weaknesses, updatedAt: Date.now() };
  await AsyncStorage.setItem(PHONE_KEY, JSON.stringify(all));
}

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
  const onPhone = (await readPhone())[key]?.weaknesses ?? [];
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
  try {
    await saveOnPhone(key, weaknesses);
    if (!uid) return;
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
