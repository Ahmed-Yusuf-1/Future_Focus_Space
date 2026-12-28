import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  deleteKeysOf,
  readSavedLaunch,
  saveGuestMode,
  savedUserKey,
  saveSignUpDraft,
  THEME_KEY,
} from '../session/savedLaunch';
import { fromSavedUser } from '../session/sessionUser';
import {
  holdLink,
  openWhenReady,
  takeHeldLink,
  whereToOpen,
} from '../session/openedLink';
import { explainWaitingLink, getSession } from '../session/session';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

jest.mock('../session/session', () => ({
  getSession: jest.fn(),
  explainWaitingLink: jest.fn(),
}));

const get = (key) => AsyncStorage.getItem(key);
const set = (key, value) => AsyncStorage.setItem(key, value);

beforeEach(() => AsyncStorage.clear());

it('forgets what is noted about a deleted account, and nothing else', async () => {
  await set('onboardingSeen:bob', '1');
  await set('onboardingSeen:ann', '1');
  await set(THEME_KEY, 'true');
  await set('recentInviteEmails:bob@example.test', '["cy@example.test"]');
  await set('recentInviteEmails:ann@example.test', '["di@example.test"]');
  await deleteKeysOf('bob', 'Bob@example.test');
  expect((await AsyncStorage.getAllKeys()).sort()).toEqual([
    THEME_KEY,
    'onboardingSeen:ann',
    'recentInviteEmails:ann@example.test',
  ]);
});

describe('what is read before the first screen', () => {
  const saved = JSON.stringify({
    uid: 'ann',
    email: 'ann@example.test',
    displayName: 'Ann',
    emailVerified: true,
    providerData: [{ providerId: 'password' }],
    createdAt: '1000',
    lastLoginAt: '2000',
  });

  it('knows the signed-in person without a connection', async () => {
    await set(savedUserKey('key'), saved);
    const launch = await readSavedLaunch('key');
    expect(launch.user).toMatchObject({
      uid: 'ann',
      displayName: 'Ann',
      providers: ['password'],
    });
    expect(launch).toMatchObject({ isGuest: false, onboardingDue: false });
  });

  it('knows when a guest was signing in as the app was closed', async () => {
    await set(savedUserKey('key'), saved);
    await saveGuestMode(true);
    expect(await readSavedLaunch('key')).toMatchObject({
      user: { uid: 'ann' },
      isGuest: true,
    });
  });

  it('starts signed out when the saved person cannot be read', async () => {
    await set(savedUserKey('key'), '{"uid":');
    expect((await readSavedLaunch('key')).user).toBeNull();
    expect(fromSavedUser('null')).toBeNull();
    expect(fromSavedUser('{"email":"a@b.co"}')).toBeNull();
  });

  it('still opens when storage fails', async () => {
    AsyncStorage.multiGet.mockRejectedValueOnce(new Error('full'));
    expect(await readSavedLaunch('key')).toMatchObject({
      user: null,
      isGuest: false,
    });
  });

  it('keeps a half-filled sign-up form for a day, without a password', async () => {
    await saveSignUpDraft({ name: 'Ann', email: 'ann@', password: 'secret' });
    expect(await get('signUpDraft')).not.toContain('secret');
    expect((await readSavedLaunch('key')).signUpDraft).toEqual({
      name: 'Ann',
      email: 'ann@',
    });

    const now = jest
      .spyOn(Date, 'now')
      .mockReturnValue(Date.now() + 25 * 60 * 60 * 1000);
    expect((await readSavedLaunch('key')).signUpDraft).toBeNull();
    now.mockRestore();
  });
});

describe('a link that was opened too early', () => {
  it('waits for its own recipient', () => {
    expect(holdLink('/pomodoro?invite=1', 'signedOut', 'ann')).toBe(true);
    expect(takeHeldLink('bob')).toBeNull();
    expect(takeHeldLink('ann')).toBeNull();

    holdLink('/pomodoro?invite=1', 'signedOut', 'ann');
    expect(takeHeldLink('ann')).toBe('/pomodoro?invite=1');
    expect(takeHeldLink('ann')).toBeNull();
  });

  it.each([
    ['ready', '/pomodoro?invite=1', false],
    ['signedOut', null, true],
    ['guest', '/signin', true],
    ['verifyEmail', null, false],
    ['onboarding', null, false],
  ])('at %s leads to %s', (stage, target, isExplained) => {
    explainWaitingLink.mockClear();
    getSession.mockReturnValue({ stage });
    expect(whereToOpen('/pomodoro?invite=1')).toBe(target);
    expect(explainWaitingLink).toHaveBeenCalledTimes(isExplained ? 1 : 0);
    expect(takeHeldLink('ann')).toBe(
      stage === 'ready' ? null : '/pomodoro?invite=1',
    );
  });

  it('goes before the first choice in onboarding', () => {
    holdLink('/pomodoro?invite=1', 'onboarding');
    openWhenReady('/activeRecall');
    expect(takeHeldLink('ann')).toBe('/pomodoro?invite=1');
    openWhenReady('/activeRecall');
    expect(takeHeldLink('ann')).toBe('/activeRecall');
  });
});
