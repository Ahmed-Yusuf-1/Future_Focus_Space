import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  deleteDataOf,
  GUEST,
  onAccountDataSwitched,
  switchDataTo,
} from '../session/accountData';
import {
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

const EVENTS = 'calendar.events.v1';
const MINUTES = 'pomodoroTotalMinutes';
const TIMER = 'pomodoroTimerState';
const get = (key) => AsyncStorage.getItem(key);
const set = (key, value) => AsyncStorage.setItem(key, value);

beforeEach(() => AsyncStorage.clear());

describe('two people on one phone', () => {
  it('leaves nothing behind for the second person', async () => {
    await switchDataTo('ann');
    await set(EVENTS, '["ann"]');
    await set(MINUTES, '50');

    expect(await switchDataTo('bob')).toBe(true);
    expect(await get(EVENTS)).toBeNull();
    expect(await get(MINUTES)).toBeNull();
  });

  it('gives both their own data back', async () => {
    await switchDataTo('ann');
    await set(EVENTS, '["ann"]');
    await switchDataTo('bob');
    await set(EVENTS, '["bob"]');

    await switchDataTo('ann');
    expect(await get(EVENTS)).toBe('["ann"]');
    await switchDataTo('bob');
    expect(await get(EVENTS)).toBe('["bob"]');
  });

  it('gives data from an older version to whoever is signed in', async () => {
    await set(EVENTS, '["old"]');
    expect(await switchDataTo('ann')).toBe(false);
    expect(await get(EVENTS)).toBe('["old"]');
  });

  it('tells screens to forget what they keep in memory', async () => {
    const forget = jest.fn();
    const stop = onAccountDataSwitched(forget);
    await switchDataTo('ann');
    await switchDataTo('ann');
    expect(forget).not.toHaveBeenCalled();
    await switchDataTo('bob');
    expect(forget).toHaveBeenCalledTimes(1);
    stop();
  });

  it('finishes a switch that was cut short', async () => {
    await switchDataTo('ann');
    await set(EVENTS, '["ann"]');
    await switchDataTo('bob');
    // Closed right after the live copy was written but before cleaning up.
    await AsyncStorage.multiSet([
      ['accountData.owner', 'ann'],
      [MINUTES, '10'],
    ]);
    await switchDataTo('ann');
    expect(await get(EVENTS)).toBe('["ann"]');
    expect(await get(MINUTES)).toBe('10');
  });

  it('keeps the data when the app closes in the middle of a switch', async () => {
    await switchDataTo('ann');
    await set(EVENTS, '["ann"]');
    // Every write after the first one is lost.
    AsyncStorage.multiRemove.mockRejectedValueOnce(new Error('closed'));
    await expect(switchDataTo('bob')).rejects.toThrow('closed');

    await switchDataTo('bob');
    expect(await get(EVENTS)).toBeNull();
    await switchDataTo('ann');
    expect(await get(EVENTS)).toBe('["ann"]');
  });
});

describe('from trying the timer to an account', () => {
  it('takes the running timer and the minutes along', async () => {
    await switchDataTo(GUEST);
    await set(MINUTES, '25');
    await set(TIMER, '{"status":"session"}');
    expect(await switchDataTo('ann')).toBe(false);
    expect(await get(MINUTES)).toBe('25');
    expect(await get(TIMER)).toBe('{"status":"session"}');
  });

  it('adds the minutes to an account that was used here before', async () => {
    await switchDataTo('ann');
    await set(MINUTES, '100');
    await set(EVENTS, '["ann"]');
    await switchDataTo(GUEST);
    expect(await get(EVENTS)).toBeNull();
    await set(MINUTES, '25');
    await switchDataTo('ann');
    expect(await get(MINUTES)).toBe('125');
    expect(await get(EVENTS)).toBe('["ann"]');
    // And they are not counted a second time.
    await switchDataTo(GUEST);
    expect(await get(MINUTES)).toBeNull();
  });
});

describe('deleting an account', () => {
  it('removes one person and leaves the other alone', async () => {
    await switchDataTo('ann');
    await set(EVENTS, '["ann"]');
    await set('launchStreak:ann', '4');
    await switchDataTo('bob');
    await set(EVENTS, '["bob"]');
    await set('launchStreak:bob', '2');
    await set(THEME_KEY, 'true');
    await set('recentInviteEmails:bob@example.test', '["cy@example.test"]');
    await set('recentInviteEmails:ann@example.test', '["di@example.test"]');

    await deleteDataOf('bob', 'Bob@example.test');
    expect(await get('recentInviteEmails:bob@example.test')).toBeNull();
    expect(await get('recentInviteEmails:ann@example.test')).not.toBeNull();
    expect(await get(EVENTS)).toBeNull();
    expect(await get('launchStreak:bob')).toBeNull();
    expect(await get('launchStreak:ann')).toBe('4');
    expect(await get(THEME_KEY)).toBe('true');
    await switchDataTo('ann');
    expect(await get(EVENTS)).toBe('["ann"]');
  });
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
    await saveGuestMode(true);
    const launch = await readSavedLaunch('key');
    expect(launch.user).toMatchObject({
      uid: 'ann',
      displayName: 'Ann',
      providers: ['password'],
    });
    expect(launch).toMatchObject({ isGuest: false, onboardingDue: false });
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

describe('a guest who signs in to an account that was here before', () => {
  beforeEach(async () => {
    await switchDataTo('ann');
    await set(EVENTS, '["ann"]');
    await set(MINUTES, '50');
    await set(TIMER, 'old timer');
    await switchDataTo(GUEST);
    await set(MINUTES, '25');
    await set(TIMER, 'running timer');
  });

  const expectBoth = async () => {
    expect(await get(EVENTS)).toBe('["ann"]');
    expect(await get(MINUTES)).toBe('75');
    expect(await get(TIMER)).toBe('running timer');
  };

  it('keeps the timer that is running and adds up the minutes', async () => {
    await switchDataTo('ann');
    await expectBoth();
  });

  it('loses nothing when the app is closed halfway', async () => {
    // Everything after the plain keys were emptied did not happen.
    const multiSet = AsyncStorage.multiSet.getMockImplementation();
    AsyncStorage.multiSet
      .mockImplementationOnce(multiSet)
      .mockRejectedValueOnce(new Error('closed'));
    await expect(switchDataTo('ann')).rejects.toThrow('closed');
    expect(await get(MINUTES)).toBeNull();

    await switchDataTo('ann');
    await expectBoth();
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
