import { useEffect } from 'react';
import { AppState } from 'react-native';
import { addTimeInApp, noteToday } from './data/activity';

const SAVE_EVERY_MS = 30_000;

const report = (error: unknown) =>
  console.warn('Could not save the time in the app', error);

/** Notes how long and on which days this person has the app open. */
export function useTimeInApp(person: string | null): void {
  useEffect(() => {
    if (!person) return;
    let since = AppState.currentState === 'active' ? Date.now() : null;

    const saveSoFar = () => {
      if (since === null) return;
      const from = since;
      since = Date.now();
      // Turned back in the meantime.
      if (since > from) addTimeInApp(person, from, since).catch(report);
    };

    noteToday(person).catch(report);
    const interval = setInterval(saveSoFar, SAVE_EVERY_MS);
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        since ??= Date.now();
        noteToday(person).catch(report);
      } else {
        saveSoFar();
        since = null;
      }
    });
    return () => {
      clearInterval(interval);
      subscription.remove();
      saveSoFar();
    };
  }, [person]);
}
