import { useCallback, useEffect, useRef, useState } from 'react';
import { tellNotSaved } from '../data/problem';
import { readSaved, save } from '../data/saved';
import { readDeepWork, type DeepWork } from './rules';

const KEY = 'deepWork';

/** What Deep Work remembers for this person. Null until it was read. */
export function useDeepWork() {
  const [state, setState] = useState<DeepWork | null>(null);
  const [isFailed, setIsFailed] = useState(false);
  /** Several changes may come before the page is drawn again. */
  const newest = useRef<DeepWork | null>(null);

  const load = useCallback(async () => {
    try {
      const read = readDeepWork(await readSaved(KEY));
      newest.current = read;
      setState(read);
      setIsFailed(false);
    } catch (error) {
      console.warn('Could not read Deep Work', error);
      setIsFailed(true);
    }
  }, []);
  useEffect(() => {
    // The state changes only after it was read.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  const change = (update: (now: DeepWork) => DeepWork) => {
    if (!newest.current) return;
    const next = update(newest.current);
    if (next === newest.current) return;
    newest.current = next;
    setState(next);
    save({ [KEY]: JSON.stringify(next) }).catch((error) =>
      tellNotSaved('Your session', error),
    );
  };
  return { state, isFailed, load, change };
}
