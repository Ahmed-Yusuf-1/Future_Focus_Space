const NOON = new Date('2026-12-28T12:00:00Z').getTime();
const MINUTE = 60_000;

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
// They belong to the phone, so they stay when the app is closed.
const mockPlanned = new Map();
const mockPhone = { granted: true };
jest.mock('expo-notifications', () => ({
  AndroidImportance: { HIGH: 4 },
  SchedulableTriggerInputTypes: { DATE: 'date' },
  setNotificationChannelAsync: jest.fn(async () => null),
  getPermissionsAsync: jest.fn(async () => ({ granted: mockPhone.granted })),
  getPresentedNotificationsAsync: jest.fn(async () => []),
  getAllScheduledNotificationsAsync: jest.fn(async () => [
    ...mockPlanned.values(),
  ]),
  scheduleNotificationAsync: jest.fn(async (request) => {
    mockPlanned.set(request.identifier, request);
    return request.identifier;
  }),
  cancelScheduledNotificationAsync: jest.fn(async (identifier) => {
    mockPlanned.delete(identifier);
  }),
}));
const mockPlay = jest.fn();
jest.mock('expo-audio', () => ({
  createAudioPlayer: () => ({ seekTo: async () => {}, play: mockPlay }),
}));

let React, renderer, AppState, phone, activity, database, settings, signals;
let timer, seen, tree, listeners;

/** Starts the app from nothing, as this person. What was saved stays. */
async function openApp(person = 'ann') {
  await closeApp();
  jest.resetModules();
  React = require('react');
  renderer = require('react-test-renderer');
  ({ AppState } = require('react-native'));
  ({ phone } = require('expo-sqlite'));
  activity = require('../data/activity');
  database = require('../data/database');
  settings = require('../settings');
  signals = require('../timer/signals');
  timer = require('../timer/timer');
  listeners = new Set();
  jest
    .spyOn(AppState, 'addEventListener')
    .mockImplementation((_event, listener) => {
      listeners.add(listener);
      return { remove: () => listeners.delete(listener) };
    });
  AppState.currentState = 'active';
  await database.switchTo(person);
  await show(person);
}

function Page({ person }) {
  timer.useTimerOf(person);
  const now = {
    timer: timer.useTimer(),
    isKnown: timer.useIsTimerKnown(),
    seconds: timer.useSecondsLeft(),
  };
  React.useLayoutEffect(() => {
    seen = now;
  });
  return null;
}
async function show(person) {
  await renderer.act(async () => {
    if (tree) tree.update(React.createElement(Page, { person }));
    else tree = renderer.create(React.createElement(Page, { person }));
  });
  await settle();
}
/** Gives the database and the notifications the moments they need. */
const settle = () =>
  renderer.act(async () => {
    for (let turn = 0; turn < 400; turn++) await Promise.resolve();
  });

async function closeApp() {
  if (!tree) return;
  await renderer.act(async () => tree.unmount());
  tree = null;
  // This also turns the clock back to when the test began.
  const now = Date.now();
  jest.clearAllTimers();
  jest.setSystemTime(now);
}
async function pass(milliseconds) {
  await renderer.act(async () => jest.advanceTimersByTime(milliseconds));
  await settle();
}
/** The app is away for a while, and nothing in it runs. */
async function away(milliseconds) {
  AppState.currentState = 'background';
  await renderer.act(async () =>
    listeners.forEach((tell) => tell('background')),
  );
  jest.setSystemTime(Date.now() + milliseconds);
  AppState.currentState = 'active';
  await renderer.act(async () => listeners.forEach((tell) => tell('active')));
  await settle();
}
async function act(change) {
  await renderer.act(async () => change());
  await settle();
}
const signalsAt = () =>
  [...mockPlanned.values()]
    .map(({ trigger }) => (trigger.date - NOON) / MINUTE)
    .sort((a, b) => a - b);

beforeEach(async () => {
  jest.useFakeTimers({ doNotFake: ['nextTick', 'queueMicrotask'] });
  jest.setSystemTime(NOON);
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  mockPlanned.clear();
  mockPlay.mockClear();
  mockPhone.granted = true;
  require('expo-sqlite').phone.wipe();
  await openApp();
});
afterEach(async () => {
  phone.failOn(null);
  await closeApp();
  jest.useRealTimers();
  jest.restoreAllMocks();
});

test('counts down by the second, and stands still while paused', async () => {
  await act(() => timer.startTimer(25));
  expect(seen.seconds).toBe(25 * 60);
  await pass(2000);
  expect(seen.seconds).toBe(25 * 60 - 2);
  await act(() => timer.togglePause());
  await pass(5000);
  expect(seen.seconds).toBe(25 * 60 - 2);
  await act(() => timer.togglePause());
  await pass(1000);
  expect(seen.seconds).toBe(25 * 60 - 3);
});

test('goes on while the app is closed', async () => {
  await act(() => timer.startTimer(25));
  await pass(5 * MINUTE);
  await closeApp();
  jest.setSystemTime(NOON + 20 * MINUTE);
  await openApp();
  expect(seen.timer.phase).toBe('focus');
  expect(seen.seconds).toBe(5 * 60);
});

test('a session that ended while the app was closed counts once', async () => {
  await act(() => timer.startTimer(25));
  await closeApp();
  jest.setSystemTime(NOON + 27 * MINUTE);
  await openApp();
  expect(seen.timer.phase).toBe('break');
  expect(seen.seconds).toBe(3 * 60);
  expect(await activity.readFocusMinutes()).toBe(25);
  await openApp();
  expect(await activity.readFocusMinutes()).toBe(25);
});

test('a paused session is still paused the next day', async () => {
  await act(() => timer.startTimer(50));
  await pass(10 * MINUTE);
  await act(() => timer.pauseTimer());
  await closeApp();
  jest.setSystemTime(NOON + 24 * 60 * MINUTE);
  await openApp();
  expect(seen.seconds).toBe(40 * 60);
  expect(signalsAt()).toEqual([]);
});

test('a phone without space loses no minutes, and counts them once', async () => {
  await act(() => timer.startTimer(25));
  phone.failOn(/INTO focus_sessions/);
  await pass(25 * MINUTE);
  expect(seen.timer.phase).toBe('break');
  expect(await activity.readFocusMinutes()).toBe(0);
  phone.failOn(null);
  await away(1000);
  expect(await activity.readFocusMinutes()).toBe(25);
  await away(1000);
  expect(await activity.readFocusMinutes()).toBe(25);
});

test('a timer that cannot be read is not taken for none', async () => {
  await act(() => timer.startTimer(25));
  await closeApp();
  require('expo-sqlite').phone.failOn(/SELECT value FROM saved/);
  await openApp();
  expect(seen.timer).toBeNull();
  phone.failOn(null);
  await away(5 * MINUTE);
  expect(seen.seconds).toBe(20 * 60);
});

test('every end that will come has its signal, planned ahead', async () => {
  await act(() => timer.startTimer(25));
  expect(signalsAt()).toEqual([25, 30, 55, 60, 85, 90, 115, 145]);
  await act(() => timer.pauseTimer());
  expect(signalsAt()).toEqual([]);
  await pass(MINUTE);
  await act(() => timer.resumeTimer());
  expect(signalsAt()[0]).toBe(26);
  await act(() => timer.endTimer());
  expect(signalsAt()).toEqual([]);
});

test('the signals follow the settings', async () => {
  await act(() => timer.startTimer(25));
  await act(() => settings.changeSetting('startBreak', false));
  expect(signalsAt()).toEqual([25]);
  await act(() => settings.changeSetting('sound', false));
  expect([...mockPlanned.values()].map(({ content }) => content.sound)).toEqual(
    [false],
  );
  await act(() => settings.changeSetting('notifications', false));
  expect(signalsAt()).toEqual([]);
});

test('on the timer page it sounds, elsewhere the notification does', async () => {
  await act(() => timer.startTimer(25));
  await pass(25 * MINUTE);
  expect(mockPlay).not.toHaveBeenCalled();
  const leave = signals.showTimerOnScreen();
  // Another page with the timer comes before this one has gone.
  signals.showTimerOnScreen()();
  await pass(5 * MINUTE);
  expect(mockPlay).toHaveBeenCalledTimes(1);
  // Without permission there is no notification, so it always sounds.
  leave();
  mockPhone.granted = false;
  await pass(25 * MINUTE);
  expect(mockPlay).toHaveBeenCalledTimes(2);
});

test('nothing sounds for what ended while nobody was here', async () => {
  await act(() => timer.startTimer(25));
  await away(26 * MINUTE);
  expect(seen.timer.phase).toBe('break');
  expect(mockPlay).not.toHaveBeenCalled();
});

test('it waits when breaks do not start by themselves', async () => {
  await act(() => settings.changeSetting('startBreak', false));
  await act(() => timer.startTimer(25));
  await pass(26 * MINUTE);
  expect(seen.timer.phase).toBe('focus');
  expect(seen.seconds).toBe(0);
  await act(() => timer.goToNextPhase());
  expect(seen.timer.phase).toBe('break');
  expect(seen.seconds).toBe(5 * 60);
});

test('only a break can be skipped', async () => {
  await act(() => timer.startTimer(25));
  await act(() => timer.goToNextPhase());
  expect(seen.timer.phase).toBe('focus');
  await pass(25 * MINUTE);
  await act(() => timer.goToNextPhase());
  expect(seen.timer).toMatchObject({ phase: 'focus', points: 1 });
  expect(seen.seconds).toBe(25 * 60);
});

test('deep work that is ended early counts, unless it was only a try', async () => {
  await act(() => timer.startTimer(90));
  expect(signalsAt()).toEqual([90]);
  expect([...mockPlanned.values()][0].content).toMatchObject({
    title: 'Deep Work is over',
    data: { isDeep: true },
  });
  await pass(4 * MINUTE);
  await act(() => expect(timer.endDeepTimer()).toBe(0));
  expect(await activity.readFocusMinutes()).toBe(0);

  await act(() => timer.startTimer(90));
  await pass(40 * MINUTE);
  await act(() => expect(timer.endDeepTimer()).toBe(40));
  expect(seen.timer).toBeNull();
  expect(signalsAt()).toEqual([]);
  expect(await activity.readFocusMinutes()).toBe(40);
});

test('deep work waits at its end and counts once', async () => {
  await act(() => timer.startTimer(60));
  await closeApp();
  jest.setSystemTime(NOON + 300 * MINUTE);
  await openApp();
  expect(seen.timer).toMatchObject({ length: 60, endsAt: null, left: 0 });
  await act(() => timer.goToNextPhase());
  expect(seen.timer.phase).toBe('focus');
  await act(() => expect(timer.endDeepTimer()).toBe(0));
  expect(await activity.readFocusMinutes()).toBe(60);
  await act(() => timer.endTimer());
  expect(seen.timer).toBeNull();
});

test('it stays with its person', async () => {
  await act(() => timer.startTimer(25));
  await act(() => database.switchTo(null));
  await show(null);
  expect(seen.timer).toBeNull();
  expect(signalsAt()).toEqual([]);
  await act(() => database.switchTo('bob'));
  await show('bob');
  expect(seen.timer).toBeNull();
  await act(() => database.switchTo(null));
  await act(() => database.switchTo('ann'));
  await show('ann');
  expect(seen.seconds).toBe(25 * 60);
  expect(signalsAt()[0]).toBe(25);
});

test('it goes on when a guest signs in, and then belongs to the account', async () => {
  await openApp('guest');
  await act(() => timer.startTimer(25));
  await pass(MINUTE);
  await act(() => database.switchTo('ann'));
  await show('ann');
  expect(seen.seconds).toBe(24 * 60);
  await openApp('ann');
  expect(seen.seconds).toBe(24 * 60);
});
