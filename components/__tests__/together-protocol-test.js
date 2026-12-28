import { leftOf, next, pause, start } from '../timer/clock';
import {
  isAway,
  isForgotten,
  messageFor,
  stageOf,
  timerFrom,
  whatHappened,
} from '../together/protocol';

const NOON = Date.UTC(2026, 11, 28, 12);
const MINUTE = 60_000;
const host = { me: 'sam@example.test', role: 'host' };
const guest = { me: 'ben@example.test', role: 'guest' };

const pending = { status: 'pending' };
const accepted = { status: 'accepted', receiverName: 'Ben' };
const started = {
  status: 'started',
  chosenLength: 25,
  syncedTimeLeft: 25 * MINUTE,
  syncTimestamp: NOON,
};
const fresh = { now: NOON, isNew: true };

describe('what happened', () => {
  test('from the invitation to the start', () => {
    expect(whatHappened(null, pending, host)).toEqual([]);
    expect(whatHappened(pending, accepted, host)).toEqual(['joined']);
    expect(whatHappened(null, accepted, guest)).toEqual([]);
    expect(whatHappened(accepted, started, guest)).toEqual(['started']);
    // The host pressed the button, so that is no news.
    expect(whatHappened(accepted, started, host)).toEqual([]);
  });

  test('versions up to 1.0.4 say "started" before anybody has', () => {
    const early = { ...accepted, status: 'started' };
    expect(whatHappened(accepted, early, guest)).toEqual([]);
    expect(stageOf(early)).toBe('ready');
    expect(whatHappened(early, started, guest)).toEqual(['started']);
  });

  test('only what the other one did is news', () => {
    const byBen = { ...started, isPaused: true, pausedBy: 'BEN@example.test' };
    expect(whatHappened(started, byBen, host)).toEqual(['paused']);
    expect(whatHappened(started, byBen, guest)).toEqual([]);
    const again = {
      ...started,
      isPaused: false,
      pausedBy: null,
      resumedBy: 'sam@example.test',
    };
    expect(whatHappened(byBen, again, host)).toEqual([]);
    expect(whatHappened(byBen, again, guest)).toEqual(['resumed']);
  });

  test('being away is not a pause', () => {
    const away = { ...started, status: 'paused', pausedBy: 'ben@example.test' };
    expect(whatHappened(started, away, host)).toEqual(['went away']);
    expect(isAway(away, host.me)).toBe(true);
    expect(isAway(away, guest.me)).toBe(false);
    expect(whatHappened(away, started, host)).toEqual(['came back']);
    expect(stageOf(away)).toBe('running');
  });

  test('the end is only the end', () => {
    const paused = { ...started, isPaused: true, pausedBy: 'ben@example.test' };
    const end = (status) => whatHappened(started, { ...paused, status }, host);
    expect(end('left')).toEqual(['left']);
    expect(end('finished')).toEqual(['ended']);
    expect(end('rejected')).toEqual(['declined']);
  });
});

test('what nobody has touched for long is forgotten', () => {
  const hours = (count) => NOON + count * 60 * MINUTE;
  expect(isForgotten(started, hours(2.5))).toBe(false);
  expect(isForgotten(started, hours(4))).toBe(true);
  const invited = { ...pending, createdAt: NOON };
  expect(isForgotten(invited, hours(23))).toBe(false);
  expect(isForgotten(invited, hours(25))).toBe(true);
});

describe('the same timer on both phones', () => {
  test('starts with what the host has', () => {
    const timer = timerFrom(started, null, fresh);
    expect(timer).toMatchObject({ phase: 'focus', length: 25, points: 0 });
    expect(leftOf(timer, NOON)).toBe(25 * MINUTE);
  });

  test('a clock that is wrong does not matter for news', () => {
    const wrong = { ...started, syncTimestamp: NOON - 40_000 };
    const timer = timerFrom(wrong, null, fresh);
    expect(leftOf(timer, NOON)).toBe(25 * MINUTE);
  });

  test('news that waited is older by as much', () => {
    const now = NOON + 10 * MINUTE;
    const timer = timerFrom(started, null, { now, isNew: false });
    expect(leftOf(timer, now)).toBe(15 * MINUTE);
  });

  test('a paused timer does not get older', () => {
    const paused = { ...started, isPaused: true, syncedTimeLeft: 7 * MINUTE };
    const now = NOON + 60 * MINUTE;
    const timer = timerFrom(paused, null, { now, isNew: false });
    expect(leftOf(timer, now)).toBe(7 * MINUTE);
    expect(timer.endsAt).toBeNull();
  });

  test('small differences are left alone, larger ones are not', () => {
    const mine = start(25, NOON);
    const sent = (left) => ({ ...started, ...messageFor(mine, left, NOON) });
    const from = (left) => timerFrom(sent(left), mine, fresh);
    expect(from(25 * MINUTE - 1500)).toBeNull();
    expect(leftOf(from(25 * MINUTE - 5000), NOON)).toBe(25 * MINUTE - 5000);
    expect(leftOf(from(5 * MINUTE), NOON)).toBe(5 * MINUTE);
  });

  test('the next phase is taken over as a whole', () => {
    const mine = start(25, NOON);
    const theirs = next(mine, NOON);
    const sent = { ...started, ...messageFor(theirs, 5 * MINUTE, NOON) };
    expect(timerFrom(sent, mine, fresh)).toEqual(theirs);
  });

  test('a break from version 1.0.4 is not taken for focus', () => {
    const mine = { ...start(25, NOON), endsAt: NOON + 1000 };
    const sent = { ...started, syncedTimeLeft: 5 * MINUTE };
    expect(timerFrom(sent, mine, fresh)).toBeNull();
    const drifted = { ...started, syncedTimeLeft: 8000 };
    expect(leftOf(timerFrom(drifted, mine, fresh), NOON)).toBe(8000);
  });

  test('a pause of the other one stops mine as well', () => {
    const mine = start(25, NOON);
    const left = 25 * MINUTE - 500;
    const sent = { ...started, isPaused: true, syncedTimeLeft: left };
    expect(timerFrom(sent, mine, fresh)).toMatchObject({
      endsAt: null,
      left,
    });
    const stopped = pause(mine, NOON + 500);
    expect(timerFrom(sent, stopped, fresh)).toBeNull();
  });

  test('nonsense changes nothing', () => {
    expect(timerFrom({ ...started, chosenLength: 3 }, null, fresh)).toBeNull();
  });
});
