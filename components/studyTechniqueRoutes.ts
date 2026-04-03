export const getTechniqueRoute = (technique: string): string | null => {
  const normalized = technique.trim().toLowerCase();

  if (!normalized) {
    return null;
  }

  if (normalized.includes('pomodoro')) {
    return '/pomodoro';
  }

  if (normalized.includes('active recall') || normalized === 'recall') {
    return '/activeRecall';
  }

  if (normalized.includes('spaced repetition') || normalized.includes('spaced-repetition')) {
    return '/spacedRepetition';
  }

  if (normalized.includes('deep work') || normalized.includes('deepwork')) {
    return '/deepWork';
  }

  return null;
};
