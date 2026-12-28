import { addDays, dateKeyOf } from '../data/dates';
import type { StudyEvent } from '../data/events';

/** Rules and names for days, months and times. Months look like "2026-12". */

export const dateOf = (dateKey: string, time = '00:00') => {
  const [year, month, day] = dateKey.split('-').map(Number);
  const [hours, minutes] = time.split(':').map(Number);
  return new Date(year, month - 1, day, hours, minutes);
};

export const startOf = ({
  dateKey,
  time,
}: Pick<StudyEvent, 'dateKey' | 'time'>) => dateOf(dateKey, time).getTime();

export const monthOf = (dateKey: string) => dateKey.slice(0, 7);
export const firstDayOf = (month: string) => `${month}-01`;
export const lastDayOf = (month: string) =>
  addDays(firstDayOf(moveMonth(month, 1)), -1);

export function moveMonth(month: string, by: number): string {
  const first = dateOf(firstDayOf(month));
  return monthOf(
    dateKeyOf(new Date(first.getFullYear(), first.getMonth() + by, 1)),
  );
}

/** The days of a month in rows of seven that begin on Sunday. */
export function weeksOf(month: string): (string | null)[][] {
  const first = firstDayOf(month);
  const cells: (string | null)[] = Array(dateOf(first).getDay()).fill(null);
  for (let day = first; monthOf(day) === month; day = addDays(day, 1))
    cells.push(day);
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks = [];
  for (let at = 0; at < cells.length; at += 7)
    weeks.push(cells.slice(at, at + 7));
  return weeks;
}

/** How dark a day is, from 0 to 4. */
export const levelOf = (minutes: number) =>
  [1, 5, 15, 45].filter((from) => minutes >= from).length;

// ── In words ────────────────────────────────────────────────────────────────

/** "Today", or "Monday, December 28". With the year when it is another one. */
export function dayName(dateKey: string, today: string): string {
  if (dateKey === today) return 'Today';
  if (dateKey === addDays(today, 1)) return 'Tomorrow';
  if (dateKey === addDays(today, -1)) return 'Yesterday';
  return fullDayName(dateKey, dateKey.slice(0, 4) !== today.slice(0, 4));
}

export const fullDayName = (dateKey: string, withYear = false) =>
  dateOf(dateKey).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: withYear ? 'numeric' : undefined,
  });

export const monthName = (month: string) =>
  dateOf(firstDayOf(month)).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

/** "14:30" or "2:30 PM", the way it is written where the person lives. */
export const timeName = (time: string) =>
  dateOf('2026-01-01', time).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });

export const usesHalfDays = () => !timeName('13:00').includes('13');

const count = (value: number, unit: string) =>
  `${value} ${unit}${value === 1 ? '' : 's'}`;

export function minutesInWords(minutes: number): string {
  const whole = Math.round(minutes);
  const hours = Math.floor(whole / 60);
  const rest = whole % 60;
  if (hours === 0) return count(rest, 'minute');
  return rest === 0
    ? count(hours, 'hour')
    : `${count(hours, 'hour')} ${count(rest, 'minute')}`;
}
