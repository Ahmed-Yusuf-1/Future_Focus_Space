import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

const MINUTE = 60_000;

/** The time, again at the beginning of every minute and when the app opens. */
export function useMinute(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const next = setTimeout(
      () => setNow(Date.now()),
      MINUTE - (Date.now() % MINUTE) + 20,
    );
    const appState = AppState.addEventListener('change', (nowIn) => {
      if (nowIn === 'active') setNow(Date.now());
    });
    return () => {
      clearTimeout(next);
      appState.remove();
    };
  }, [now]);
  return now;
}
