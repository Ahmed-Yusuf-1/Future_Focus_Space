import { goalInWords, nextStep, shortTime } from '../profile/nextStep';

const NOW = new Date(2026, 11, 28, 12).getTime();
const event = (time) => ({
  title: 'Biology',
  technique: 'Pomodoro',
  dateKey: '2026-12-28',
  time,
});
const nothing = { due: 0, events: [], focusToday: 0, goal: 0 };
const route = (more) => nextStep({ ...nothing, ...more }, NOW).route;

test('cards that are due come first, then what is planned', () => {
  const all = { due: 3, events: [event('16:00')], goal: 50 };
  expect(nextStep({ ...nothing, ...all }, NOW).title).toBe('Review 3 cards');
  expect(nextStep({ ...nothing, due: 1 }, NOW).title).toBe('Review 1 card');
  expect(route({ ...all, due: 0 })).toBe('/calendar');
  // What has begun already is no reminder any more.
  expect(route({ goal: 50, events: [event('09:00')] })).toBe('/pomodoro');
});

test('a goal counts until it is reached', () => {
  const step = nextStep({ ...nothing, goal: 50, focusToday: 24.6 }, NOW);
  expect(step.about).toBe('26 minutes left to your goal');
  expect(goalInWords(24.6, 50)).toBe('24 of 50 minutes of focus');
  expect(goalInWords(50, 50)).toMatch(/reached/);
  expect(route({ goal: 50, focusToday: 50 })).toBe('/activeRecall');
  expect(route({})).toBe('/activeRecall');
});

test('time fits on a tile', () => {
  expect([0, 59.4, 60, 90, 599, 7200].map(shortTime)).toEqual([
    '0 min',
    '59 min',
    '1 h',
    '1.5 h',
    '10 h',
    '120 h',
  ]);
});
