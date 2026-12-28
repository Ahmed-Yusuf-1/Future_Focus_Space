/** The page of a technique, or null when there is none. */
export function getTechniqueRoute(
  technique: string,
  /** What to study, for a page that asks for it. */
  topic?: string,
): string | null {
  const name = technique.trim().toLowerCase();
  if (name.includes('pomodoro')) return '/pomodoro';
  if (name.includes('active recall') || name === 'recall')
    return topic
      ? `/activeRecall?topic=${encodeURIComponent(topic)}`
      : '/activeRecall';
  if (/spaced[ -]repetition/.test(name)) return '/spacedRepetition';
  if (/deep ?work/.test(name))
    return topic ? `/deepWork?goal=${encodeURIComponent(topic)}` : '/deepWork';
  return null;
}
