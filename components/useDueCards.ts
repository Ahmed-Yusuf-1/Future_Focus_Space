import { useState, useCallback } from 'react';
import { useFocusEffect } from 'expo-router/react-navigation';
import { 
  readSpacedRepetitionBlocks, 
  SpacedRepetitionCard
} from './spacedRepetitionStorage';

/**
 * Custom hook to filter and provide cards that are due for review.
 */
export const useDueCards = (blockId: string) => {
  const [dueCards, setDueCards] = useState<SpacedRepetitionCard[]>([]);
  const [blockName, setBlockName] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const loadDueCards = useCallback(async (silent = false) => {
    if (!silent) setIsLoading(true);
    try {
      const blocks = await readSpacedRepetitionBlocks();
      const block = blocks.find((b) => b.id === blockId);

      if (block) {
        setBlockName(block.name);
        
        // A card is due if its due timestamp (ms) is <= now (ms).
        const now = Date.now();
        const filtered = block.cards.filter((card) => card.due <= now);

        // Sort by due date (oldest first)
        filtered.sort((a, b) => a.due - b.due);

        setDueCards(filtered);
      }
    } catch (error) {
      console.error('Error loading due cards:', error);
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, [blockId]);

  useFocusEffect(
    useCallback(() => {
      loadDueCards();
    }, [loadDueCards])
  );

  return { 
    dueCards, 
    isLoading, 
    refetch: (silent?: boolean) => loadDueCards(silent),
    blockName
  };
};
