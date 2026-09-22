import React from 'react';
import renderer from 'react-test-renderer';
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { usePomodoro } from '../usePomodoro';
import { getAutoStartBreakEnabled } from '../autoStartSettings';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);
jest.mock('expo-audio', () => {
  const player = { seekTo: jest.fn(), play: jest.fn() };
  return { useAudioPlayer: () => player };
});
jest.mock('expo-notifications', () => ({
  setNotificationChannelAsync: jest.fn().mockResolvedValue(undefined),
  cancelScheduledNotificationAsync: jest.fn().mockResolvedValue(undefined),
  AndroidImportance: { HIGH: 4 },
  SchedulableTriggerInputTypes: { TIME_INTERVAL: 'timeInterval' },
}));
jest.mock('../notificationSettings', () => ({
  getNotificationsEnabled: jest.fn().mockResolvedValue(false),
  getSoundEffectsEnabled: jest.fn().mockResolvedValue(false),
  scheduleNotificationIfEnabled: jest.fn().mockResolvedValue(null),
}));
jest.mock('../autoStartSettings', () => ({
  getAutoStartBreakEnabled: jest.fn().mockResolvedValue(true),
  getAutoStartSessionEnabled: jest.fn().mockResolvedValue(true),
}));
jest.mock('../pomodoroSettings', () => ({
  getDefaultPomodoroDuration: jest.fn().mockResolvedValue(25),
}));

let timer;
let tree;
let listeners;

function TimerProbe() {
  const value = usePomodoro();
  React.useLayoutEffect(() => {
    timer = value;
  }, [value]);
  return null;
}

beforeEach(async () => {
  jest.useFakeTimers();
  jest.setSystemTime(new Date('2026-09-19T12:00:00Z'));
  await AsyncStorage.clear();
  getAutoStartBreakEnabled.mockResolvedValue(true);
  listeners = new Set();
  jest.spyOn(AppState, 'addEventListener').mockImplementation((event, listener) => {
    listeners.add(listener);
    return { remove: () => listeners.delete(listener) };
  });
  AppState.currentState = 'active';
  await renderer.act(async () => {
    tree = renderer.create(<TimerProbe />);
  });
});

afterEach(async () => {
  await renderer.act(async () => tree.unmount());
  expect(listeners.size).toBe(0);
  jest.clearAllTimers();
  jest.useRealTimers();
  jest.restoreAllMocks();
});

async function advanceTime(milliseconds) {
  await renderer.act(async () => jest.advanceTimersByTime(milliseconds));
}

async function changeAppState(state) {
  AppState.currentState = state;
  await renderer.act(async () => {
    await Promise.all([...listeners].map(listener => listener(state)));
  });
}

it('keeps timer controls stable across ticks and honors pause/resume', async () => {
  await renderer.act(async () => timer.startTimer());
  const controls = ['startTimer', 'pauseTimer', 'resumeTimer', 'resetTimer', 'togglePause'];
  const originalControls = controls.map(name => timer[name]);
  await advanceTime(2000);
  expect(timer.timeLeft).toBe(25 * 60 * 1000 - 2000);
  controls.forEach((name, index) => expect(timer[name]).toBe(originalControls[index]));
  expect(listeners.size).toBe(1);

  await renderer.act(async () => timer.pauseTimer());
  const pausedTime = timer.timeLeft;
  await advanceTime(5000);
  expect(timer.timeLeft).toBe(pausedTime);
  await renderer.act(async () => timer.resumeTimer());
  await advanceTime(1000);
  expect(timer.timeLeft).toBe(pausedTime - 1000);
});

it('starts with the current selection and resets persisted state', async () => {
  await renderer.act(async () => timer.setChosenLength(50));
  await renderer.act(async () => timer.startTimer());
  expect(timer.timeLeft).toBe(50 * 60 * 1000);
  await advanceTime(500);
  expect(await AsyncStorage.getItem('pomodoroTimerState')).not.toBeNull();
  await renderer.act(async () => timer.resetTimer());
  expect(timer.status).toBe('setup');
  expect(timer.timeLeft).toBeNull();
  expect(timer.points).toBe(0);
  expect(await AsyncStorage.getItem('pomodoroTimerState')).toBeNull();
});

it('accounts for time in the background exactly once', async () => {
  await renderer.act(async () => timer.startTimer());
  await advanceTime(1000);
  await changeAppState('background');
  const beforeBackground = timer.timeLeft;
  await advanceTime(5000);
  expect(timer.timeLeft).toBe(beforeBackground);
  await changeAppState('active');
  expect(timer.timeLeft).toBe(beforeBackground - 5000);
  await advanceTime(1000);
  expect(timer.timeLeft).toBe(beforeBackground - 6000);
});

it('does not deduct background time from a paused session', async () => {
  await renderer.act(async () => timer.startTimer());
  await renderer.act(async () => timer.pauseTimer());
  await changeAppState('background');
  await advanceTime(5000);
  await changeAppState('active');
  expect(timer.timeLeft).toBe(25 * 60 * 1000);
  expect(timer.isPaused).toBe(true);
});

it('transitions through a short break and records completed minutes once', async () => {
  await renderer.act(async () => timer.startTimer());
  await renderer.act(async () => timer.setTimeLeft(0));
  expect(timer.status).toBe('break');
  expect(timer.timeLeft).toBe(5 * 60 * 1000);
  expect(timer.points).toBe(1);
  expect(await AsyncStorage.getItem('pomodoroTotalMinutes')).toBe('25');
  await renderer.act(async () => timer.setTimeLeft(0));
  expect(timer.status).toBe('session');
  expect(timer.timeLeft).toBe(25 * 60 * 1000);
  expect(await AsyncStorage.getItem('pomodoroTotalMinutes')).toBe('25');
});

it('waits for manual advance when automatic breaks are disabled', async () => {
  getAutoStartBreakEnabled.mockResolvedValue(false);
  await renderer.act(async () => timer.startTimer());
  await renderer.act(async () => timer.setTimeLeft(0));
  expect(timer.status).toBe('session');
  expect(timer.isPaused).toBe(true);
  await renderer.act(async () => timer.advanceAfterCompletion());
  expect(timer.status).toBe('break');
  expect(timer.isPaused).toBe(false);
});
