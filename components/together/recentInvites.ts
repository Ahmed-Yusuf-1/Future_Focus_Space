import AsyncStorage from '@react-native-async-storage/async-storage';
import { readSaved, save } from '../data/saved';

const KEY = 'recentInvites';
/** Where versions up to 1.0.4 kept them, for each address. */
const OLD_KEY = 'recentInviteEmails:';
const MOST = 5;

const emailsIn = (text: string | null): string[] => {
  const found: unknown = JSON.parse(text ?? '[]');
  return Array.isArray(found)
    ? found.filter((email) => typeof email === 'string').slice(0, MOST)
    : [];
};

/** Who was invited lately. Only suggestions, so this never fails. */
export async function readRecentInvites(ownEmail: string): Promise<string[]> {
  try {
    const saved =
      (await readSaved(KEY)) ??
      (await AsyncStorage.getItem(OLD_KEY + ownEmail.toLowerCase()));
    return emailsIn(saved);
  } catch {
    return [];
  }
}

export async function noteInvite(ownEmail: string, friend: string) {
  try {
    const others = await readRecentInvites(ownEmail);
    const recent = [friend, ...others.filter((email) => email !== friend)];
    await save({ [KEY]: JSON.stringify(recent.slice(0, MOST)) });
  } catch (error) {
    console.warn('The invitation is not among the suggestions', error);
  }
}
