import AsyncStorage from '@react-native-async-storage/async-storage';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

let settings;
const openApp = () => {
  jest.resetModules();
  jest.doMock('@react-native-async-storage/async-storage', () => AsyncStorage);
  settings = require('../settings');
};

beforeEach(async () => {
  await AsyncStorage.clear();
  openApp();
});

const USUAL = {
  notifications: true,
  sound: true,
  startFocus: true,
  startBreak: true,
  focusMinutes: 25,
  dailyGoal: 0,
};

test('are kept, and understood as older versions saved them', async () => {
  expect(await settings.getSettings()).toEqual(USUAL);
  await AsyncStorage.multiSet([
    ['notificationsEnabled', 'false'],
    ['autoStartBreakEnabled', 'false'],
    ['defaultPomodoroDuration', '50'],
    ['dailyFocusGoal', '30'],
  ]);
  openApp();
  const saved = {
    ...USUAL,
    notifications: false,
    startBreak: false,
    focusMinutes: 50,
    // Not one of the goals there are.
    dailyGoal: 0,
  };
  expect(await settings.getSettings()).toEqual(saved);
  await settings.changeSetting('sound', false);
  await settings.changeSetting('dailyGoal', 100);
  openApp();
  expect(await settings.getSettings()).toEqual({
    ...saved,
    sound: false,
    dailyGoal: 100,
  });
});

test('tell who listens what has changed, once', async () => {
  const listener = jest.fn();
  settings.onSettingChange(listener);
  await settings.changeSetting('sound', false);
  await settings.changeSetting('sound', false);
  expect(listener.mock.calls).toEqual([['sound']]);
});

test('go back when they cannot be saved', async () => {
  AsyncStorage.setItem.mockRejectedValueOnce(new Error('full'));
  await expect(settings.changeSetting('sound', false)).rejects.toThrow('full');
  expect((await settings.getSettings()).sound).toBe(true);
});

test('work when they cannot be read, and are read the next time', async () => {
  await AsyncStorage.setItem('soundEffectsEnabled', 'false');
  AsyncStorage.multiGet.mockRejectedValueOnce(new Error('locked'));
  expect(await settings.getSettings()).toEqual(USUAL);
  expect((await settings.getSettings()).sound).toBe(false);
});
