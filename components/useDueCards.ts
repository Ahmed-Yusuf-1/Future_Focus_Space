import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router/react-navigation';
import { readDueCards, type Card } from './data/decks';

/** The cards of a deck that should be reviewed now. */
export function useDueCards(deckId: string) {
  const [dueCards, setDueCards] = useState<Card[]>([]);
  const [blockName, setBlockName] = useState('');
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>(
    'loading',
  );

  const refetch = useCallback(async () => {
    try {
      const deck = await readDueCards(deckId);
      setBlockName(deck?.name ?? '');
      setDueCards(deck?.cards ?? []);
      setStatus('ready');
    } catch (error) {
      console.warn('Could not read the due cards', error);
      setStatus('failed');
    }
  }, [deckId]);

  useFocusEffect(
    useCallback(() => {
      void refetch();
    }, [refetch]),
  );

  return { dueCards, blockName, status, refetch };
}
