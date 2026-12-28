import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import { onIdTokenChanged, signOut } from 'firebase/auth';
import { setDoc } from 'firebase/firestore';
import { auth } from '@/firebase/firebaseConfig';
import { phone } from 'expo-sqlite';
import { currentPerson, switchTo } from '../data/database';
import { saveTimer, readFocusMinutes } from '../data/activity';
import {
  expectNewEmail,
  followFirebase,
  forgetDeletedAccount,
  getSession,
  loadSession,
  signOutHere,
  startGuest,
} from '../session/session';
import { savedUserKey } from '../session/savedLaunch';
import { routeForNotification } from '../usePushNotifications';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: { signOut: jest.fn(async () => null) },
}));
jest.mock('@/firebase/firebaseConfig', () => ({
  auth: { currentUser: null },
  authApiKey: 'key',
  db: {},
}));
jest.mock('firebase/auth', () => ({
  onIdTokenChanged: jest.fn(),
  signOut: jest.fn(),
}));
jest.mock('firebase/firestore', () => ({
  doc: (_db, ...path) => path.join('/'),
  setDoc: jest.fn(async () => {}),
}));
jest.mock('expo-notifications', () => ({
  AndroidImportance: { HIGH: 4, MAX: 5 },
  SchedulableTriggerInputTypes: { DATE: 'date' },
  setNotificationHandler: jest.fn(),
  setNotificationChannelAsync: jest.fn(async () => null),
  getPermissionsAsync: jest.fn(async () => ({ granted: true })),
  getAllScheduledNotificationsAsync: jest.fn(async () => []),
  scheduleNotificationAsync: jest.fn(async () => 'new-id'),
  cancelAllScheduledNotificationsAsync: jest.fn(async () => {}),
}));
jest.mock('expo-router', () => ({ router: {}, usePathname: jest.fn() }));

const person = (uid, more = {}) => ({
  uid,
  email: `${uid}@example.test`,
  displayName: uid,
  photoURL: null,
  emailVerified: true,
  providerData: [{ providerId: 'password' }],
  metadata: {
    creationTime: 'Mon, 01 Dec 2025 10:00:00 GMT',
    lastSignInTime: 'Mon, 08 Dec 2025 10:00:00 GMT',
  },
  ...more,
});

let report;
/** What Firebase would say, followed by everything that it sets in motion. */
async function firebaseSays(user) {
  auth.currentUser = user;
  report(user);
  await new Promise((resolve) => setTimeout(resolve, 20));
}

beforeAll(async () => {
  onIdTokenChanged.mockImplementation((_auth, listener) => {
    report = listener;
    return () => {};
  });
  signOut.mockImplementation(async () => {
    auth.currentUser = null;
    report(null);
  });
  await loadSession();
  followFirebase();
});

beforeEach(async () => {
  await signOutHere();
  await switchTo(null);
  await AsyncStorage.clear();
  jest.clearAllMocks();
});

describe('signing in and out', () => {
  test('someone new is ready once their data is in place', async () => {
    await firebaseSays(person('sam'));
    expect(getSession()).toMatchObject({
      stage: 'ready',
      user: { uid: 'sam' },
      notice: null,
    });
    expect(currentPerson()).toBe('sam');
  });

  test('signing out changes the screens before anything else', async () => {
    await firebaseSays(person('sam'));
    const done = signOutHere();
    expect(getSession()).toMatchObject({ stage: 'signedOut', notice: null });
    await done;
    expect(signOut).toHaveBeenCalled();
    expect(getSession()).toMatchObject({ stage: 'signedOut', notice: null });
  });

  test('signing out makes the phone forget the account', async () => {
    await firebaseSays(person('sam'));
    await AsyncStorage.setItem(savedUserKey('key'), '{"uid":"sam"}');
    await signOutHere();
    expect(await AsyncStorage.getItem(savedUserKey('key'))).toBeNull();
    expect(setDoc).toHaveBeenCalledWith(
      'users/sam',
      { pushToken: null },
      { merge: true },
    );
    expect(
      Notifications.cancelAllScheduledNotificationsAsync,
    ).toHaveBeenCalled();
  });

  test('a deleted account is not written to again', async () => {
    await firebaseSays(person('sam'));
    await saveTimer(null, [{ id: 'one-25', endedAt: Date.now(), minutes: 25 }]);
    expect([...phone.files.keys()]).toContain('person-sam.db');
    await forgetDeletedAccount();
    expect(setDoc).not.toHaveBeenCalled();
    expect([...phone.files.keys()]).not.toContain('person-sam.db');
    expect(getSession().stage).toBe('signedOut');
  });

  test('an account that the server dropped is explained', async () => {
    await firebaseSays(person('sam'));
    await firebaseSays(null);
    expect(getSession()).toMatchObject({
      stage: 'signedOut',
      notice: { kind: 'ended' },
    });
  });

  test('a confirmed new address is explained once', async () => {
    await firebaseSays(person('sam', { emailVerified: false }));
    expect(getSession().stage).toBe('verifyEmail');
    expectNewEmail('new@example.test');
    await firebaseSays(null);
    expect(getSession().notice).toEqual({
      kind: 'emailConfirmed',
      email: 'new@example.test',
    });
    await firebaseSays(person('sam'));
    await firebaseSays(null);
    expect(getSession().notice).toEqual({ kind: 'ended' });
  });

  test('an address that was never confirmed is forgotten', async () => {
    await firebaseSays(person('sam', { emailVerified: false }));
    expectNewEmail('new@example.test');
    await signOutHere();
    await firebaseSays(person('kim'));
    await firebaseSays(null);
    expect(getSession().notice).toEqual({ kind: 'ended' });
  });

  test('signing out does not wait for Google for ever', async () => {
    await firebaseSays(person('sam'));
    GoogleSignin.signOut.mockImplementationOnce(() => new Promise(() => {}));
    await signOutHere();
    expect(signOut).toHaveBeenCalled();
  });

  test('a guest who signs in is no longer a guest', async () => {
    await startGuest();
    expect(getSession().stage).toBe('guest');
    await saveTimer(null, [{ id: 'one-25', endedAt: Date.now(), minutes: 25 }]);
    await firebaseSays(person('kay'));
    expect(await readFocusMinutes()).toBe(25);
    await signOutHere();
    expect(currentPerson()).toBeNull();
    expect(getSession().stage).toBe('signedOut');
  });
});

describe('where a notification leads', () => {
  test('an invitation opens the timer, whatever else it says', () => {
    expect(
      routeForNotification({ inviteId: 'a b&c', technique: 'Active Recall' }),
    ).toBe('/pomodoro?invite=a%20b%26c');
  });

  test('a study session opens its method', () => {
    expect(
      routeForNotification({
        source: 'calendar-event',
        technique: 'Active Recall',
      }),
    ).toBe('/activeRecall');
  });

  test('a session with its own method opens the calendar', () => {
    expect(
      routeForNotification({ source: 'calendar-event', technique: 'Mind map' }),
    ).toBe('/(tabs)/calendar');
  });

  test('anything else only opens the app', () => {
    expect(routeForNotification(null)).toBeNull();
    expect(routeForNotification({ inviteId: 4 })).toBeNull();
    expect(routeForNotification({ source: 'reengagement' })).toBeNull();
  });
});
