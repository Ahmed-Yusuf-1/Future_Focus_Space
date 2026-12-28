import { isDeep, isLongBreak, isPaused, isWaiting, type Timer } from './clock';

export function nameOf(timer: Timer) {
  const name = isLongBreak(timer)
    ? 'Long break'
    : timer.phase === 'break'
      ? 'Break'
      : 'Focus';
  if (isWaiting(timer)) return `${name} is over`;
  return isPaused(timer) ? `${name}, paused` : name;
}

/** In one line, for other pages. */
export function describeTimer(timer: Timer, minutes: number) {
  const left = `${minutes} ${minutes === 1 ? 'minute' : 'minutes'} left.`;
  if (isDeep(timer)) {
    if (isWaiting(timer)) return 'Your session is over. How did it go?';
    return isPaused(timer) ? `Paused: ${left}` : left;
  }
  if (isWaiting(timer))
    return timer.phase === 'focus'
      ? 'Session complete. Time for a break.'
      : 'Break is over. Ready for the next session?';
  return `${nameOf(timer)}: ${left}`;
}
