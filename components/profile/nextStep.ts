import { minutesInWords, startOf, timeName } from '../calendar/days';
import type { StudyEvent } from '../data/events';

export type Known = {
  /** Flashcards that are due. */
  due: number;
  /** What is planned for today, in order. */
  events: StudyEvent[];
  focusToday: number;
  /** 0 is no goal. */
  goal: number;
};
export type NextStep = { title: string; about: string; route: string };

/**
 * One thing worth doing now. Cards come first, because they are the only thing
 * that gets harder by waiting.
 */
export function nextStep(known: Known, now: number): NextStep {
  const { due, events, focusToday, goal } = known;
  if (due > 0)
    return {
      title: `Review ${due} ${due === 1 ? 'card' : 'cards'}`,
      about: 'You are about to forget them.',
      route: '/review',
    };
  const event = events.find((one) => startOf(one) > now);
  if (event)
    return {
      title: `${event.title} at ${timeName(event.time)}`,
      about: `Planned for today: ${event.technique}`,
      route: '/calendar',
    };
  const left = Math.ceil(goal - focusToday);
  if (goal > 0 && left > 0)
    return {
      title: 'Start a focus session',
      about: `${minutesInWords(left)} left to your goal`,
      route: '/pomodoro',
    };
  return {
    title: 'Test yourself on a topic',
    about: 'Remembering it is what makes it stick.',
    route: '/activeRecall',
  };
}

/** The same words wherever the goal is shown. */
export const goalInWords = (focusToday: number, goal: number) =>
  focusToday >= goal
    ? `You have reached your goal of ${minutesInWords(goal)}`
    : `${Math.floor(focusToday)} of ${minutesInWords(goal)} of focus`;

/** Short enough for a tile: "45 min", "3.5 h", "120 h". */
export function shortTime(minutes: number): string {
  const whole = Math.round(minutes);
  if (whole < 60) return `${whole} min`;
  const hours = Math.round(whole / 6) / 10;
  return `${hours < 10 ? hours : Math.round(hours)} h`;
}
