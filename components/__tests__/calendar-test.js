import {
  dayName,
  lastDayOf,
  levelOf,
  minutesInWords,
  moveMonth,
  startOf,
  weeksOf,
} from '../calendar/days';
import {
  againForm,
  eventOf,
  formOf,
  newForm,
  OTHER,
  whatIsWrong,
} from '../calendar/form';

const at = (...parts) => new Date(...parts).getTime();
const planned = (more = {}) => ({
  id: 'a',
  title: 'Biology',
  dateKey: '2026-12-28',
  time: '14:30',
  durationMinutes: 45,
  technique: 'Active Recall',
  techniqueSummary: null,
  notes: null,
  ...more,
});

describe('a month', () => {
  test('begins under its weekday and has all its days', () => {
    const weeks = weeksOf('2026-12');
    // December 1, 2026 is a Tuesday.
    expect(weeks[0].slice(0, 3)).toEqual([null, null, '2026-12-01']);
    expect(weeks.flat().filter(Boolean)).toHaveLength(31);
    expect(weeks.every((week) => week.length === 7)).toBe(true);
    expect(weeksOf('2026-02')).toHaveLength(4);
    expect(lastDayOf('2028-02')).toBe('2028-02-29');
  });

  test('leads into another year', () => {
    expect(moveMonth('2026-12', 1)).toBe('2027-01');
    expect(moveMonth('2026-01', -1)).toBe('2025-12');
  });

  test('has every day once when the clocks change', () => {
    for (const month of ['2026-03', '2026-04', '2026-10', '2026-11']) {
      const days = weeksOf(month).flat().filter(Boolean);
      expect(new Set(days).size).toBe(days.length);
      expect(days.at(-1)).toBe(lastDayOf(month));
    }
  });
});

test('days and times have names people use', () => {
  const today = '2026-12-31';
  expect(dayName(today, today)).toBe('Today');
  expect(dayName('2027-01-01', today)).toBe('Tomorrow');
  expect(dayName('2026-12-30', today)).toBe('Yesterday');
  expect(dayName('2026-12-28', today)).toBe('Monday, December 28');
  expect(dayName('2027-01-04', today)).toBe('Monday, January 4, 2027');
  expect(minutesInWords(1)).toBe('1 minute');
  expect(minutesInWords(60)).toBe('1 hour');
  expect(minutesInWords(135)).toBe('2 hours 15 minutes');
  // Never "1 hour 60 minutes".
  expect(minutesInWords(119.6)).toBe('2 hours');
});

test('a day gets darker with the time studied', () => {
  expect([0, 0.5, 1, 5, 25, 45, 300].map(levelOf)).toEqual([
    0, 0, 1, 2, 3, 4, 4,
  ]);
});

describe('the form', () => {
  test('begins at the next full hour, also shortly before midnight', () => {
    const day = '2026-12-28';
    expect(newForm(day, at(2026, 11, 28, 14, 5))).toMatchObject({
      dateKey: day,
      time: '15:00',
    });
    expect(newForm(day, at(2026, 11, 28, 23, 30))).toMatchObject({
      dateKey: '2026-12-29',
      time: '00:00',
    });
    expect(newForm('2027-01-05', at(2026, 11, 28, 23, 30))).toMatchObject({
      dateKey: '2027-01-05',
      time: '16:00',
    });
  });

  test('says what is wrong, one thing at a time', () => {
    const now = at(2026, 11, 28, 14, 30);
    const form = { ...newForm('2026-12-28', now), title: 'Biology' };
    expect(whatIsWrong(form, now)).toBeNull();
    const field = (more) => whatIsWrong({ ...form, ...more }, now)?.field;
    expect(field({ title: '  ' })).toBe('title');
    expect(field({ technique: OTHER, other: ' ' })).toBe('other');
    expect(field({ time: '14:30' })).toBe('time');
    expect(field({ time: '14:31' })).toBeUndefined();
    for (const minutes of ['', '0', '1.5', 'ten', '-5', '9999'])
      expect(field({ minutes })).toBe('minutes');
  });

  test('gives back what was planned, also with a technique of their own', () => {
    for (const event of [
      planned(),
      planned({ technique: 'Reading', notes: 'chapter 4' }),
    ])
      expect(eventOf(formOf(event), 'a')).toEqual(event);
  });

  test('plans the same again for the next time it can be', () => {
    const old = planned({ dateKey: '2026-12-01' });
    expect(againForm(old, at(2026, 11, 28, 9))).toMatchObject({
      dateKey: '2026-12-28',
      time: '14:30',
    });
    expect(againForm(old, at(2026, 11, 28, 14, 30)).dateKey).toBe('2026-12-29');
  });
});

test('a session begins at its time on the phone', () => {
  expect(startOf(planned())).toBe(at(2026, 11, 28, 14, 30));
});
