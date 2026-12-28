/**
 * Days as "2026-12-28", in the time zone of the phone. They are counted with
 * the calendar and not in steps of 24 hours, because the day on which the
 * clocks change has 23 or 25.
 */

const two = (value: number) => String(value).padStart(2, '0');

export const dateKeyOf = (date: Date) =>
  `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;

export const isDateKey = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) && addDays(value, 0) === value;

export function addDays(dateKey: string, days: number): string {
  const [year, month, day] = dateKey.split('-').map(Number);
  return dateKeyOf(new Date(year, month - 1, day + days));
}
