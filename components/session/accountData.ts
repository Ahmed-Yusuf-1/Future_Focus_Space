import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Keeps each person's study data apart on a shared phone.
 *
 * The features read and write plain keys such as "calendar.events.v1". Only one
 * person's data sits under those keys at a time. When somebody else signs in,
 * it is moved into a drawer with the owner's id, and comes back when they do.
 * Target 3 replaces this with storage that is separate from the start.
 */

export const GUEST = 'guest';
const OWNER_KEY = 'accountData.owner';
const DRAWER_PREFIX = 'accountData.saved';
const MINUTES_KEY = 'pomodoroTotalMinutes';
const TIMER_KEY = 'pomodoroTimerState';

/** Study data. Settings such as theme and sound belong to the phone instead. */
export const ACCOUNT_KEYS = [
  '@focus_space_spaced_repetition_blocks_v1',
  '@focus_space_review_horizon_histogram_v1',
  'calendar.events.v1',
  'activeRecallStudyMaterialsCacheV1',
  'activeRecallWeaknessesCacheV1',
  MINUTES_KEY,
  TIMER_KEY,
  'activeSessionId',
  'userRole',
  'pauseTimeStamp',
] as const;

const drawerKey = (owner: string, key: string) =>
  `${DRAWER_PREFIX}:${owner}:${key}`;
const drawer = (owner: string) =>
  ACCOUNT_KEYS.map((key) => drawerKey(owner, key));

type Listener = () => void;
const listeners = new Set<Listener>();

/** For anything that keeps a person's data in memory and must forget it. */
export function onAccountDataSwitched(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

async function read(keys: readonly string[]): Promise<(string | null)[]> {
  const pairs = await AsyncStorage.multiGet([...keys]);
  return pairs.map(([, value]) => value);
}

let queue: Promise<unknown> = Promise.resolve();

/** Runs one change at a time, even if the one before it failed. */
function inOrder<T>(task: () => Promise<T>): Promise<T> {
  const next = queue.then(task, task);
  queue = next.catch(() => {});
  return next;
}

/**
 * Makes the plain keys belong to `owner`. Returns whether they changed hands.
 *
 * Every step leaves the data readable: copies are written before anything is
 * removed, and the owner is only changed together with the new data. If the app
 * is closed halfway, the next call finishes the job.
 */
export function switchDataTo(owner: string): Promise<boolean> {
  return inOrder(async () => {
    const [previous, ...live] = await read([OWNER_KEY, ...ACCOUNT_KEYS]);

    // Data from before owners were recorded belongs to whoever is here now.
    if (previous === null) {
      await AsyncStorage.setItem(OWNER_KEY, owner);
      return false;
    }

    const saved = await read(drawer(owner));
    const hasDrawer = saved.some((value) => value !== null);

    if (previous === owner) {
      // Only happens after a switch that was cut short.
      const missing = ACCOUNT_KEYS.flatMap((key, i) =>
        live[i] === null && saved[i] !== null
          ? [[key, saved[i]] as [string, string]]
          : [],
      );
      if (missing.length > 0) await AsyncStorage.multiSet(missing);
      if (hasDrawer) await AsyncStorage.multiRemove(drawer(owner));
      return missing.length > 0;
    }

    // Whatever a guest did becomes part of the account they sign in to.
    if (previous === GUEST && !hasDrawer) {
      await AsyncStorage.setItem(OWNER_KEY, owner);
      return false;
    }

    const copies = ACCOUNT_KEYS.flatMap((key, i) =>
      live[i] === null
        ? []
        : [[drawerKey(previous, key), live[i]] as [string, string]],
    );
    if (copies.length > 0) await AsyncStorage.multiSet(copies);
    await AsyncStorage.multiRemove([...ACCOUNT_KEYS]);

    const restored = new Map<string, string>();
    ACCOUNT_KEYS.forEach((key, i) => {
      if (saved[i] !== null) restored.set(key, saved[i]);
    });
    if (previous === GUEST) {
      // Normally still under the plain keys, or already in the drawer when the
      // app was closed halfway.
      const inDrawer = await read(drawer(GUEST));
      const ofGuest = (key: (typeof ACCOUNT_KEYS)[number]) => {
        const i = ACCOUNT_KEYS.indexOf(key);
        return live[i] ?? inDrawer[i];
      };
      const guestMinutes = Number(ofGuest(MINUTES_KEY)) || 0;
      const ownMinutes = Number(restored.get(MINUTES_KEY)) || 0;
      if (guestMinutes > 0)
        restored.set(MINUTES_KEY, String(guestMinutes + ownMinutes));
      // The timer that is running in front of them is the one to keep.
      const guestTimer = ofGuest(TIMER_KEY);
      if (guestTimer) restored.set(TIMER_KEY, guestTimer);
    }
    await AsyncStorage.multiSet([...restored, [OWNER_KEY, owner]]);
    await AsyncStorage.multiRemove([
      ...drawer(owner),
      ...(previous === GUEST ? drawer(GUEST) : []),
    ]);

    listeners.forEach((listener) => listener());
    return true;
  });
}

/**
 * Forgets one person's data, for when their account is deleted. The addresses
 * they invited are kept under their own address instead of their id.
 */
export function deleteDataOf(
  owner: string,
  email: string | null = null,
): Promise<void> {
  return inOrder(async () => {
    const all = await AsyncStorage.getAllKeys();
    const theirs = all.filter(
      (key) =>
        key.endsWith(`:${owner}`) ||
        key.includes(`:${owner}:`) ||
        (email && key.endsWith(`:${email.toLowerCase()}`)),
    );
    const current = await AsyncStorage.getItem(OWNER_KEY);
    const isInUse = current === null || current === owner;
    if (isInUse) theirs.push(...ACCOUNT_KEYS);
    await AsyncStorage.multiRemove(theirs);
    // Nobody's from here on, so that the next person gets their own data back.
    if (isInUse) await AsyncStorage.setItem(OWNER_KEY, GUEST);
    listeners.forEach((listener) => listener());
  });
}
