import AsyncStorage from '@react-native-async-storage/async-storage';

const SPACED_REPETITION_STORAGE_KEY = '@focus_space_spaced_repetition_blocks_v1';

export type CardReviewLevel = 'easy' | 'good' | 'hard' | 'difficult';

export type SpacedRepetitionCard = {
  id: string;
  question: string;
  answer: string;
  reviewLevel?: CardReviewLevel;
};

export type SpacedRepetitionBlock = {
  id: string;
  name: string;
  cards: SpacedRepetitionCard[];
};

export const createSpacedRepetitionId = () =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const isReviewLevel = (value: unknown): value is CardReviewLevel =>
  value === 'easy' || value === 'good' || value === 'hard' || value === 'difficult';

const isCardShape = (value: unknown): value is SpacedRepetitionCard => {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;

  return (
    typeof candidate.id === 'string' &&
    typeof candidate.question === 'string' &&
    typeof candidate.answer === 'string' &&
    (candidate.reviewLevel === undefined || isReviewLevel(candidate.reviewLevel))
  );
};

const isBlockShape = (value: unknown): value is SpacedRepetitionBlock => {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Record<string, unknown>;

  if (typeof candidate.id !== 'string' || typeof candidate.name !== 'string') {
    return false;
  }

  if (!Array.isArray(candidate.cards)) {
    return false;
  }

  return candidate.cards.every(isCardShape);
};

const normalizeBlocks = (value: unknown): SpacedRepetitionBlock[] => {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter(isBlockShape).map((block) => ({
    id: block.id,
    name: block.name.trim(),
    cards: block.cards.map((card) => ({
      id: card.id,
      question: card.question,
      answer: card.answer,
      reviewLevel: isReviewLevel(card.reviewLevel) ? card.reviewLevel : undefined,
    })),
  }));
};

export const readSpacedRepetitionBlocks = async (): Promise<SpacedRepetitionBlock[]> => {
  try {
    const raw = await AsyncStorage.getItem(SPACED_REPETITION_STORAGE_KEY);
    if (!raw) return [];

    const parsed = JSON.parse(raw);
    return normalizeBlocks(parsed);
  } catch {
    return [];
  }
};

export const writeSpacedRepetitionBlocks = async (
  blocks: SpacedRepetitionBlock[],
): Promise<void> => {
  try {
    await AsyncStorage.setItem(
      SPACED_REPETITION_STORAGE_KEY,
      JSON.stringify(normalizeBlocks(blocks)),
    );
  } catch {
    // Intentionally ignored to keep UI responsive when storage is unavailable.
  }
};

export const appendSpacedRepetitionBlock = async (
  blockName: string,
): Promise<SpacedRepetitionBlock[]> => {
  const trimmedName = blockName.trim();
  const currentBlocks = await readSpacedRepetitionBlocks();

  if (!trimmedName) {
    return currentBlocks;
  }

  const nextBlocks = [
    ...currentBlocks,
    {
      id: createSpacedRepetitionId(),
      name: trimmedName,
      cards: [],
    },
  ];

  await writeSpacedRepetitionBlocks(nextBlocks);
  return nextBlocks;
};

export const appendCardToBlock = async (
  blockId: string,
  question: string,
  answer: string,
): Promise<SpacedRepetitionBlock[]> => {
  const trimmedQuestion = question.trim();
  const trimmedAnswer = answer.trim();
  const currentBlocks = await readSpacedRepetitionBlocks();

  if (!blockId || !trimmedQuestion || !trimmedAnswer) {
    return currentBlocks;
  }

  const nextBlocks = currentBlocks.map((block) => {
    if (block.id !== blockId) {
      return block;
    }

    return {
      ...block,
      cards: [
        ...block.cards,
        {
          id: createSpacedRepetitionId(),
          question: trimmedQuestion,
          answer: trimmedAnswer,
        },
      ],
    };
  });

  await writeSpacedRepetitionBlocks(nextBlocks);
  return nextBlocks;
};

export const setCardReviewLevel = async (
  blockId: string,
  cardId: string,
  reviewLevel: CardReviewLevel,
): Promise<SpacedRepetitionBlock[]> => {
  const currentBlocks = await readSpacedRepetitionBlocks();

  if (!blockId || !cardId || !isReviewLevel(reviewLevel)) {
    return currentBlocks;
  }

  const nextBlocks = currentBlocks.map((block) => {
    if (block.id !== blockId) {
      return block;
    }

    return {
      ...block,
      cards: block.cards.map((card) =>
        card.id === cardId
          ? {
              ...card,
              reviewLevel,
            }
          : card,
      ),
    };
  });

  await writeSpacedRepetitionBlocks(nextBlocks);
  return nextBlocks;
};
