import {
  advance,
  comingEnds,
  isDeep,
  isLongBreak,
  isPaused,
  isWaiting,
  leftOf,
  minutesDone,
  minutesOf,
  next,
  pause,
  readTimer,
  resume,
  setLeft,
  start,
} from '../timer/clock';

const MINUTE = 60_000;
const NOON = Date.UTC(2026, 11, 28, 12);
const both = { startFocus: true, startBreak: true };
const none = { startFocus: false, startBreak: false };
const at = (minutes) => NOON + minutes * MINUTE;

test('what is left follows from the end, however long nobody looked', () => {
  const timer = start(25, NOON);
  expect(leftOf(timer, NOON)).toBe(25 * MINUTE);
  expect(leftOf(timer, at(10))).toBe(15 * MINUTE);
  expect(leftOf(timer, at(300))).toBe(0);
});

test('a clock that was turned back never makes a session longer', () => {
  const timer = start(25, NOON);
  expect(leftOf(timer, at(-600))).toBeLessThanOrEqual(25 * MINUTE + 10_000);
});

test('a pause keeps what is left', () => {
  const paused = pause(start(50, NOON), at(20));
  expect(isPaused(paused)).toBe(true);
  expect(leftOf(paused, at(500))).toBe(30 * MINUTE);
  const running = resume(paused, at(500));
  expect(isPaused(running)).toBe(false);
  expect(leftOf(running, at(510))).toBe(20 * MINUTE);
});

test('four short sessions, or two long ones, earn the long break', () => {
  const breaks = (length) => {
    let timer = start(length, NOON);
    const found = [];
    for (let phase = 0; phase < 8; phase++) {
      timer = next(timer, NOON);
      if (timer.phase === 'break') found.push(minutesOf(timer));
    }
    return found;
  };
  expect(breaks(25)).toEqual([5, 5, 5, 30]);
  expect(breaks(50)).toEqual([10, 30, 10, 30]);
});

test('phases follow each other without a gap while the app is closed', () => {
  // 25 focus, 5 break, 25 focus, and two minutes into the second break.
  const { timer, finished } = advance(start(25, NOON), at(57), both, false);
  expect(timer).toMatchObject({ phase: 'break', points: 2 });
  expect(leftOf(timer, at(57))).toBe(3 * MINUTE);
  expect(finished).toEqual([
    { endedAt: at(25), minutes: 25 },
    { endedAt: at(55), minutes: 25 },
  ]);
});

test('a forgotten timer stops after the long break', () => {
  const { timer, finished } = advance(start(25, NOON), at(6000), both, false);
  expect(isLongBreak(timer)).toBe(true);
  expect(isWaiting(timer)).toBe(true);
  expect(finished).toHaveLength(4);
});

test('with the app open it goes on after the long break', () => {
  const longBreak = { ...start(25, NOON), phase: 'break', points: 0 };
  const { timer } = advance(longBreak, at(25), both, true);
  expect(timer).toMatchObject({ phase: 'focus', points: 0, endsAt: at(50) });
});

test('what does not start by itself waits', () => {
  const { timer, finished } = advance(start(25, NOON), at(90), none, false);
  expect(timer.phase).toBe('focus');
  expect(isWaiting(timer)).toBe(true);
  expect(finished).toHaveLength(1);
  // Waiting is not finishing again.
  expect(advance(timer, at(200), none, false).finished).toEqual([]);
  expect(next(timer, at(200))).toMatchObject({
    phase: 'break',
    endsAt: at(205),
  });
});

test('before the end nothing changes', () => {
  const timer = start(25, NOON);
  expect(advance(timer, at(24.99), both, false).timer).toBe(timer);
});

test('the signals are the ends that will really come', () => {
  const ends = comingEnds(start(25, NOON), both);
  expect(ends.map(({ at }) => (at - NOON) / MINUTE)).toEqual([
    25, 30, 55, 60, 85, 90, 115, 145,
  ]);
  expect(ends.filter((end) => end.isBeforeLongBreak)).toEqual([ends[6]]);
  expect(comingEnds(start(25, NOON), none)).toHaveLength(1);
  expect(comingEnds(pause(start(25, NOON), at(1)), both)).toEqual([]);
  // Nobody hears a signal for something that then does not happen.
  let timer = start(25, NOON);
  for (const end of ends) {
    expect(timer.endsAt).toBe(end.at);
    timer = advance(timer, end.at, both, false).timer;
  }
  expect(isWaiting(timer)).toBe(true);
});

test('a long session has nothing after it', () => {
  const timer = start(90, NOON);
  expect(isDeep(timer)).toBe(true);
  expect(isDeep(start(50, NOON))).toBe(false);
  const over = advance(timer, at(6000), both, true);
  expect(isWaiting(over.timer)).toBe(true);
  expect(over.finished).toEqual([{ endedAt: at(90), minutes: 90 }]);
  expect(comingEnds(timer, both)).toEqual([
    { at: at(90), phase: 'focus', isBeforeLongBreak: false, isDeep: true },
  ]);
  expect(readTimer(JSON.stringify(timer))).toEqual(timer);
  expect(readTimer(JSON.stringify({ ...timer, phase: 'break' }))).toBeNull();
});

test('what was done is counted without the pauses', () => {
  const paused = pause(start(60, NOON), at(20.9));
  expect(minutesDone(paused, at(500))).toBe(20);
  expect(minutesDone(resume(paused, at(500)), at(510))).toBe(30);
});

test('two phones agree on what is left', () => {
  expect(leftOf(setLeft(start(25, NOON), 3000, at(5)), at(5))).toBe(3000);
  const paused = pause(start(25, NOON), at(5));
  expect(isPaused(setLeft(paused, 3000, at(5)))).toBe(true);
});

test('only a real timer is read again', () => {
  const timer = start(25, NOON);
  expect(readTimer(JSON.stringify(timer))).toEqual(timer);
  for (const text of [
    null,
    '',
    '{',
    'null',
    '[]',
    JSON.stringify({ ...timer, length: 26 }),
    JSON.stringify({ ...timer, points: 4 }),
    JSON.stringify({ ...timer, endsAt: 'soon' }),
    JSON.stringify({ ...timer, left: -1 }),
  ])
    expect(readTimer(text)).toBeNull();
});
