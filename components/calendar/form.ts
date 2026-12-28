import { addDays, dateKeyOf } from '../data/dates';
import type { StudyEvent } from '../data/events';
import { startOf } from './days';

/** What somebody types in to plan a session. */
export type Form = {
  title: string;
  technique: string;
  /** The name of a technique that is not in the list. */
  other: string;
  dateKey: string;
  time: string;
  minutes: string;
  notes: string;
};

export const TECHNIQUES = [
  'Active Recall',
  'Pomodoro',
  'Spaced Repetition',
  'Deep Work',
];
export const OTHER = 'Something else';
const LONGEST = 24 * 60;

/** Empty for a day. Today it begins at the next full hour. */
export function newForm(dateKey: string, now: number): Form {
  const next = new Date(now);
  next.setHours(next.getHours() + 1, 0, 0, 0);
  const isToday = dateKey === dateKeyOf(new Date(now));
  return {
    title: '',
    technique: TECHNIQUES[0],
    other: '',
    // Late in the evening the next full hour is tomorrow.
    dateKey: isToday ? dateKeyOf(next) : dateKey,
    time: isToday ? timeOf(next) : '16:00',
    minutes: '45',
    notes: '',
  };
}

export const timeOf = (date: Date) =>
  [date.getHours(), date.getMinutes()]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');

/** Filled with what was planned, to change it. */
export function formOf(event: StudyEvent): Form {
  const isKnown = TECHNIQUES.includes(event.technique);
  return {
    title: event.title,
    technique: isKnown ? event.technique : OTHER,
    other: isKnown ? '' : event.technique,
    dateKey: event.dateKey,
    time: event.time,
    minutes: `${event.durationMinutes}`,
    notes: event.notes ?? '',
  };
}

/** To do the same once more. If its time has passed today, it is tomorrow. */
export function againForm(event: StudyEvent, now: number): Form {
  const today = dateKeyOf(new Date(now));
  const isLater = startOf({ dateKey: today, time: event.time }) > now;
  return { ...formOf(event), dateKey: isLater ? today : addDays(today, 1) };
}

export type Problem = { field: keyof Form; text: string };

export function whatIsWrong(form: Form, now: number): Problem | null {
  if (!form.title.trim())
    return { field: 'title', text: 'Write what you want to study.' };
  if (form.technique === OTHER && !form.other.trim())
    return { field: 'other', text: 'Write how you want to study.' };
  if (startOf(form) <= now)
    return { field: 'time', text: 'This time has passed. Pick a later one.' };
  const minutes = Number(form.minutes);
  if (!Number.isInteger(minutes) || minutes < 1 || minutes > LONGEST)
    return { field: 'minutes', text: 'Enter a number of minutes, such as 45.' };
  return null;
}

export const eventOf = (form: Form, id: string): StudyEvent => ({
  id,
  title: form.title.trim(),
  dateKey: form.dateKey,
  time: form.time,
  durationMinutes: Number(form.minutes),
  technique: form.technique === OTHER ? form.other.trim() : form.technique,
  techniqueSummary: null,
  notes: form.notes.trim() || null,
});
