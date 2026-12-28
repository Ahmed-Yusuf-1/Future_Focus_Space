import { useCallback, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router/react-navigation';

/**
 * Something saved on the phone, read again whenever its page or the app is
 * opened, because in the meantime it can be another day. `read` has to stay the same function for as long as it reads the same thing.
 */
export function useReading<Value>(read: () => Promise<Value>) {
  const [state, setState] = useState<{
    status: 'loading' | 'ready' | 'failed';
    value: Value | null;
    /** When it was read. What is "now" and "tomorrow" counts from here. */
    at: number;
  }>({ status: 'loading', value: null, at: 0 });
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const number = ++latest.current;
    try {
      const value = await read();
      // An older answer never replaces a newer one.
      if (number === latest.current)
        setState({ status: 'ready', value, at: Date.now() });
    } catch (error) {
      console.warn('Could not read', error);
      if (number === latest.current)
        setState((before) => ({ ...before, status: 'failed' }));
    }
  }, [read]);

  useFocusEffect(
    useCallback(() => {
      void reload();
      const appState = AppState.addEventListener('change', (nowIn) => {
        if (nowIn === 'active') void reload();
      });
      return () => appState.remove();
    }, [reload]),
  );
  return { ...state, reload };
}
