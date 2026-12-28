import { Alert } from 'react-native';

/** Says why something could not be saved, and that it is not saved. */
export function tellNotSaved(what: string, error: unknown): void {
  console.warn('Not saved:', what, error);
  const isFull = /full|ENOSPC|no space/i.test(String(error));
  Alert.alert(
    `${what} was not saved`,
    isFull
      ? 'Your phone has no space left. Free some up and try again.'
      : 'Something went wrong on this phone. Please try again.',
  );
}
