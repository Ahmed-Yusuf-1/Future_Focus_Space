const NOON = new Date('2026-12-28T12:00:00Z').getTime();
const MINUTE = 60_000;
const SAM = 'sam@example.test';
const BEN = 'ben@example.test';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
const mockShown = [];
jest.mock('expo-notifications', () => ({
  AndroidImportance: { HIGH: 4 },
  SchedulableTriggerInputTypes: { DATE: 'date' },
  setNotificationChannelAsync: jest.fn(async () => null),
  getPermissionsAsync: jest.fn(async () => ({ granted: true })),
  getPresentedNotificationsAsync: jest.fn(async () => []),
  getAllScheduledNotificationsAsync: jest.fn(async () => []),
  scheduleNotificationAsync: jest.fn(async (request) => {
    if (request.trigger === null) mockShown.push(request.content.body);
  }),
  cancelScheduledNotificationAsync: jest.fn(async () => {}),
}));
jest.mock('expo-audio', () => ({
  createAudioPlayer: () => ({ seekTo: async () => {}, play: () => {} }),
}));

// The document that both phones share. It outlives the app on this one.
const mockServer = { data: null, sent: [], follower: null, isOffline: false };
const mockTell = () =>
  mockServer.follower?.({
    exists: () => mockServer.data !== null,
    data: () => ({ ...mockServer.data }),
    metadata: { fromCache: mockServer.isOffline },
  });
jest.mock('@/firebase/firebaseConfig', () => ({ db: {} }));
jest.mock('firebase/firestore', () => {
  const update = (_at, changes) => {
    mockServer.data = { ...mockServer.data, ...changes };
    mockServer.sent.push(changes);
    mockTell();
  };
  return {
    doc: (_db, ...path) => path.join('/'),
    onSnapshot: (_at, _options, follower) => {
      mockServer.follower = follower;
      Promise.resolve().then(mockTell);
      return () => (mockServer.follower = null);
    },
    updateDoc: async (at, changes) => update(at, changes),
    runTransaction: async (_db, run) =>
      run({
        get: async () => ({
          exists: () => mockServer.data !== null,
          data: () => mockServer.data,
        }),
        update,
      }),
  };
});

let React, renderer, AppState, timer, together, signals;
let seen, tree, listeners, leaveTimer;

function App({ email }) {
  timer.useTimerOf('ann');
  together.useTogetherAs(email, timer.useIsTimerKnown());
  const now = {
    timer: timer.useTimer(),
    seconds: timer.useSecondsLeft(),
    together: together.useTogether(),
    news: together.useNews(),
  };
  React.useLayoutEffect(() => {
    seen = now;
  });
  return null;
}

async function openApp(email = SAM) {
  await closeApp();
  jest.resetModules();
  React = require('react');
  renderer = require('react-test-renderer');
  ({ AppState } = require('react-native'));
  timer = require('../timer/timer');
  together = require('../together/session');
  signals = require('../timer/signals');
  listeners = new Set();
  jest
    .spyOn(AppState, 'addEventListener')
    .mockImplementation((_event, listener) => {
      listeners.add(listener);
      return { remove: () => listeners.delete(listener) };
    });
  AppState.currentState = 'active';
  await require('../data/database').switchTo('ann');
  leaveTimer = signals.showTimerOnScreen();
  await renderer.act(async () => {
    tree = renderer.create(React.createElement(App, { email }));
  });
  await settle();
}
async function closeApp() {
  if (!tree) return;
  await renderer.act(async () => tree.unmount());
  tree = null;
  mockServer.follower = null;
  const now = Date.now();
  jest.clearAllTimers();
  jest.setSystemTime(now);
}
const settle = () =>
  renderer.act(async () => {
    for (let turn = 0; turn < 400; turn++) await Promise.resolve();
  });
async function act(change) {
  let result;
  await renderer.act(async () => {
    result = await change();
  });
  await settle();
  return result;
}
const pass = (milliseconds) =>
  act(() => jest.advanceTimersByTime(milliseconds));
async function turn(state) {
  AppState.currentState = state;
  await act(() => listeners.forEach((tell) => tell(state)));
}
/** What the phone of the other person writes. */
const friend = (changes) =>
  act(() => {
    mockServer.data = { ...mockServer.data, ...changes };
    mockTell();
  });
const lastSent = () => mockServer.sent.at(-1);

const invitation = {
  id: 'one',
  status: 'pending',
  senderName: 'Sam',
  senderEmail: SAM,
  receiverEmail: BEN,
  receiverName: null,
  createdAt: NOON,
};

/** Sam has invited Ben, who has said yes. */
async function asHost() {
  mockServer.data = { ...invitation };
  await openApp(SAM);
  await act(() => together.waitForFriend('one', BEN));
  await friend({ status: 'accepted', receiverName: 'Ben' });
}
async function asGuest() {
  mockServer.data = { ...invitation };
  await openApp(BEN);
  await act(() => together.answer(invitation, true, 'Ben'));
}
const startsNow = (left = 25 * MINUTE + 5000) => ({
  status: 'started',
  chosenLength: 25,
  isPaused: false,
  syncedTimeLeft: left,
  syncTimestamp: Date.now(),
  phase: 'focus',
  points: 0,
});

beforeEach(() => {
  jest.useFakeTimers({ now: NOON, doNotFake: ['queueMicrotask', 'nextTick'] });
  Object.assign(mockServer, {
    data: null,
    sent: [],
    follower: null,
    isOffline: false,
  });
  mockShown.length = 0;
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(async () => {
  await closeApp();
  require('expo-sqlite').phone.wipe();
  jest.useRealTimers();
});

test('from the invitation to the start, as the host', async () => {
  mockServer.data = { ...invitation };
  await openApp(SAM);
  await act(() => together.waitForFriend('one', BEN));
  expect(seen.together).toMatchObject({ stage: 'waiting', email: BEN });

  await friend({ status: 'accepted', receiverName: 'Ben' });
  expect(seen.together).toMatchObject({ stage: 'ready', friend: 'Ben' });
  expect(seen.news.text).toMatch(/Ben has joined/);
  expect(seen.timer).toBeNull();

  await act(() => together.startTogether(25));
  // It stands still until both begin.
  expect(seen.seconds).toBe(25 * 60);
  expect(seen.together.stage).toBe('running');
  expect(lastSent()).toMatchObject({
    status: 'started',
    chosenLength: 25,
    syncedTimeLeft: 25 * MINUTE + 5000,
    phase: 'focus',
    points: 0,
  });
});

test('the guest gets the timer of the host', async () => {
  await asGuest();
  expect(mockServer.data).toMatchObject({
    status: 'accepted',
    receiverName: 'Ben',
  });
  expect(seen.together).toMatchObject({ stage: 'ready', friend: 'Sam' });
  await pass(MINUTE);
  await friend(startsNow());
  // It stands still until both begin.
  expect(seen.seconds).toBe(25 * 60);
  expect(seen.news.text).toBe('Sam started the timer.');
});

test('both can pause and go on', async () => {
  await asHost();
  await act(() => together.startTogether(25));
  await pass(5 * MINUTE + 5000);
  await act(() => together.togglePauseForBoth());
  expect(lastSent()).toMatchObject({
    isPaused: true,
    pausedBy: SAM,
    syncedTimeLeft: 20 * MINUTE,
  });
  await pass(MINUTE);
  expect(seen.seconds).toBe(20 * 60);

  await friend({
    isPaused: false,
    pausedBy: null,
    resumedBy: BEN,
    syncedTimeLeft: 20 * MINUTE,
    syncTimestamp: Date.now(),
  });
  expect(seen.news.text).toBe('Ben resumed the timer.');
  await pass(MINUTE);
  expect(seen.seconds).toBe(19 * 60);
});

test('version 1.0.4 pauses without saying what is left', async () => {
  await asHost();
  await act(() => together.startTogether(25));
  await pass(5 * MINUTE + 5000);
  await friend({ isPaused: true, pausedBy: BEN, pausedAt: Date.now() });
  await pass(MINUTE);
  expect(seen.seconds).toBe(20 * 60);
  expect(seen.news.text).toBe('Ben paused the timer.');
});

test('leaving the app for a moment stops nothing for the other one', async () => {
  await asHost();
  await act(() => together.startTogether(25));
  await friend({ status: 'paused', pausedBy: BEN });
  expect(seen.together.isFriendAway).toBe(true);
  await pass(MINUTE + 5000);
  expect(seen.seconds).toBe(24 * 60);
  await friend({ status: 'started' });
  expect(seen.together.isFriendAway).toBe(false);

  await turn('background');
  expect(lastSent()).toEqual({ status: 'paused', pausedBy: SAM });
  await turn('active');
  expect(lastSent()).toEqual({ status: 'started' });
  // Only looking at the notifications is not leaving.
  const count = mockServer.sent.length;
  await turn('inactive');
  await turn('active');
  expect(mockServer.sent).toHaveLength(count);
});

test('the host says which phase comes next', async () => {
  await asHost();
  await act(() => together.startTogether(25));
  await pass(25 * MINUTE + 5000);
  expect(seen.timer).toMatchObject({ phase: 'break', points: 1 });
  expect(lastSent()).toMatchObject({ phase: 'break', points: 1 });
});

test('the end of the other one is the end, their leaving is not', async () => {
  await asHost();
  await act(() => together.startTogether(25));
  await friend({ status: 'left' });
  expect(seen.together).toBeNull();
  expect(seen.timer).not.toBeNull();
  expect(seen.news.text).toMatch(/Ben has left/);

  mockServer.data = null;
  await asGuest();
  await friend(startsNow());
  await friend({ status: 'finished' });
  expect(seen.together).toBeNull();
  expect(seen.timer).toBeNull();
  expect(seen.news.text).toBe('Sam ended the session.');
});

test('an app that was closed finds its way back', async () => {
  await asGuest();
  await friend(startsNow(25 * MINUTE));
  await closeApp();
  jest.setSystemTime(Date.now() + 10 * MINUTE);
  await openApp(BEN);
  expect(seen.together).toMatchObject({ stage: 'running', friend: 'Sam' });
  expect(seen.seconds).toBe(15 * 60);
  // That it had started was known before.
  expect(seen.news).toBeNull();

  // It was paused by the other one in the meantime.
  await closeApp();
  mockServer.data = {
    ...mockServer.data,
    isPaused: true,
    pausedBy: SAM,
    syncedTimeLeft: 12 * MINUTE,
    syncTimestamp: Date.now(),
  };
  jest.setSystemTime(Date.now() + 5 * MINUTE);
  await openApp(BEN);
  expect(seen.seconds).toBe(12 * 60);
  expect(seen.news.text).toBe('Sam paused the timer.');

  await closeApp();
  await openApp(BEN);
  expect(seen.news).toBeNull();
});

test('a session from yesterday does not come back', async () => {
  await asGuest();
  await friend(startsNow());
  await act(() => timer.endTimer());
  await closeApp();
  jest.setSystemTime(Date.now() + 20 * 60 * MINUTE);
  await openApp(BEN);
  expect(seen.together).toBeNull();
  expect(seen.timer).toBeNull();
});

test('no answer, a no, and an invitation that is taken back', async () => {
  mockServer.data = { ...invitation };
  await openApp(SAM);
  await act(() => together.waitForFriend('one', BEN));
  await friend({ status: 'rejected' });
  expect(seen.together).toBeNull();
  expect(seen.news.text).toBe(`${BEN} cannot join right now.`);

  mockServer.data = { ...invitation };
  await act(() => together.waitForFriend('one', BEN));
  await act(() => together.leave());
  expect(lastSent()).toEqual({ status: 'left' });
  expect(seen.together).toBeNull();

  mockServer.data = { ...invitation };
  await act(() => together.waitForFriend('one', BEN));
  await closeApp();
  jest.setSystemTime(NOON + 25 * 60 * MINUTE);
  await openApp(SAM);
  expect(seen.together).toBeNull();
  expect(seen.news.text).toBe(`${BEN} did not answer your invitation.`);
});

test('one that is closed cannot be accepted', async () => {
  mockServer.data = { ...invitation, status: 'left' };
  await openApp(BEN);
  const problem = await act(() => together.answer(invitation, true, 'Ben'));
  expect(problem).toMatch(/no longer open/);
  expect(seen.together).toBeNull();
});

test('without a connection the timer goes on by itself', async () => {
  await asHost();
  await act(() => together.startTogether(25));
  mockServer.isOffline = true;
  await friend({});
  expect(seen.together.isOffline).toBe(true);
  await pass(MINUTE + 5000);
  expect(seen.seconds).toBe(24 * 60);
  mockServer.isOffline = false;
  await friend({});
  expect(seen.together.isOffline).toBe(false);
});

test('who is on another page gets a notification', async () => {
  await asHost();
  leaveTimer();
  await friend({ status: 'left' });
  expect(mockShown).toEqual(['Ben has left the session. You can go on alone.']);
});
