import AsyncStorage from '@react-native-async-storage/async-storage';
import { calculateNextReviewState, Rating } from './fsrsService';

const SPACED_REPETITION_STORAGE_KEY = '@focus_space_spaced_repetition_blocks_v1';

/**
 * FSRS (Free Spaced Repetition Scheduler) v6 Card States
 */
export enum CardState {
  New = 0,
  Learning = 1,
  Review = 2,
  Relearning = 3,
}

/**
 * Enhanced Spaced Repetition Card Schema for FSRS v6
 * Using High-Resolution Unix Epoch Milliseconds (number) for timestamps.
 */
export type SpacedRepetitionCard = {
  id: string;
  question: string;
  answer: string;
  
  // --- FSRS v6 Specific Properties ---
  /** Unix Epoch Milliseconds of when the card is next due for review */
  due: number;
  /** Stability: Memory strength (days until recall probability drops to 90%) */
  stability: number;
  /** Difficulty: Inherent cognitive friction (1-10) */
  difficulty: number;
  /** Days since the last review */
  elapsed_days: number;
  /** The interval until the next review scheduled by the algorithm */
  scheduled_days: number;
  /** Total number of successful reviews */
  reps: number;
  /** Total number of times the card was forgotten (lapses) */
  lapses: number;
  /** Current state of the card (New, Learning, Review, Relearning) */
  state: CardState;
  /** Current step in the learning/relearning process */
  learning_steps: number;
  /** Unix Epoch Milliseconds of the exact millisecond the last review occurred */
  last_review?: number;
  /** The last rating given to this card (1: Again, 2: Hard, 3: Good, 4: Easy) */
  last_rating?: Rating;
};

export type SpacedRepetitionBlock = {
  id: string;
  name: string;
  cards: SpacedRepetitionCard[];
};

export const createSpacedRepetitionId = () =>
  `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

const isCardState = (value: unknown): value is CardState =>
  typeof value === 'number' && Object.values(CardState).includes(value);

/**
 * Helper to ensure a value is a Unix timestamp (number).
 * Handles migration from ISO strings if necessary.
 */
const ensureTimestamp = (value: any): number => {
  if (typeof value === 'number') return value;
  if (typeof value === 'string') {
    const parsed = Date.parse(value);
    return isNaN(parsed) ? Date.now() : parsed;
  }
  return Date.now();
};

const isCardShape = (value: unknown): value is SpacedRepetitionCard => {
  if (!value || typeof value !== 'object') return false;
  const c = value as Record<string, unknown>;

  return (
    typeof c.id === 'string' &&
    typeof c.question === 'string' &&
    typeof c.answer === 'string' &&
    typeof c.due === 'number' &&
    typeof c.stability === 'number' &&
    typeof c.difficulty === 'number' &&
    isCardState(c.state)
  );
};

const normalizeBlocks = (value: unknown): SpacedRepetitionBlock[] => {
  if (!Array.isArray(value)) return [];

  return value.map((rawBlock: any) => ({
    id: String(rawBlock.id || createSpacedRepetitionId()),
    name: String(rawBlock.name || 'Untitled Block').trim(),
    cards: Array.isArray(rawBlock.cards) 
      ? rawBlock.cards.map((rawCard: any) => ({
          id: String(rawCard.id || createSpacedRepetitionId()),
          question: String(rawCard.question || ''),
          answer: String(rawCard.answer || ''),
          due: ensureTimestamp(rawCard.due),
          stability: typeof rawCard.stability === 'number' ? rawCard.stability : 0,
          difficulty: typeof rawCard.difficulty === 'number' ? rawCard.difficulty : 0,
          elapsed_days: typeof rawCard.elapsed_days === 'number' ? rawCard.elapsed_days : 0,
          scheduled_days: typeof rawCard.scheduled_days === 'number' ? rawCard.scheduled_days : 0,
          reps: typeof rawCard.reps === 'number' ? rawCard.reps : 0,
          lapses: typeof rawCard.lapses === 'number' ? rawCard.lapses : 0,
          state: isCardState(rawCard.state) ? rawCard.state : CardState.New,
          learning_steps: typeof rawCard.learning_steps === 'number' ? rawCard.learning_steps : 0,
          last_review: rawCard.last_review ? ensureTimestamp(rawCard.last_review) : undefined,
          last_rating: typeof rawCard.last_rating === 'number' ? rawCard.last_rating : undefined,
        }))
      : [],
  }));
};

export const readSpacedRepetitionBlocks = async (): Promise<SpacedRepetitionBlock[]> => {
  try {
    const raw = await AsyncStorage.getItem(SPACED_REPETITION_STORAGE_KEY);
    return raw ? normalizeBlocks(JSON.parse(raw)) : [];
  } catch {
    return [];
  }
};

export const writeSpacedRepetitionBlocks = async (blocks: SpacedRepetitionBlock[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(SPACED_REPETITION_STORAGE_KEY, JSON.stringify(blocks));
  } catch (error) {
    console.error('Failed to write blocks:', error);
  }
};

export const appendSpacedRepetitionBlock = async (blockName: string): Promise<SpacedRepetitionBlock[]> => {
  const current = await readSpacedRepetitionBlocks();
  const next = [...current, { id: createSpacedRepetitionId(), name: blockName.trim(), cards: [] }];
  await writeSpacedRepetitionBlocks(next);
  return next;
};

export const deleteSpacedRepetitionBlock = async (blockId: string): Promise<SpacedRepetitionBlock[]> => {
  const current = await readSpacedRepetitionBlocks();
  const next = current.filter((block) => block.id !== blockId);
  await writeSpacedRepetitionBlocks(next);
  return next;
};

export const appendCardToBlock = async (blockId: string, question: string, answer: string): Promise<SpacedRepetitionBlock[]> => {
  const current = await readSpacedRepetitionBlocks();
  const now = Date.now();

  const next = current.map((block) => {
    if (block.id !== blockId) return block;

    const newCard: SpacedRepetitionCard = {
      id: createSpacedRepetitionId(),
      question: question.trim(),
      answer: answer.trim(),
      due: now,
      stability: 0,
      difficulty: 0,
      elapsed_days: 0,
      scheduled_days: 0,
      reps: 0,
      lapses: 0,
      state: CardState.New,
      learning_steps: 0,
    };
    return { ...block, cards: [...block.cards, newCard] };
  });

  await writeSpacedRepetitionBlocks(next);
  return next;
};

export const deleteCardFromBlock = async (blockId: string, cardId: string): Promise<SpacedRepetitionBlock[]> => {
  const current = await readSpacedRepetitionBlocks();
  const next = current.map((block) => {
    if (block.id !== blockId) return block;
    return {
      ...block,
      cards: block.cards.filter((card) => card.id !== cardId),
    };
  });
  await writeSpacedRepetitionBlocks(next);
  return next;
};

export const submitCardReview = async (blockId: string, cardId: string, grade: Rating): Promise<SpacedRepetitionBlock[]> => {
  const current = await readSpacedRepetitionBlocks();
  const next = current.map((block) => {
    if (block.id !== blockId) return block;
    return {
      ...block,
      cards: block.cards.map((card) => {
        if (card.id !== cardId) return card;
        const updatedCard = calculateNextReviewState(card, grade);
        return {
          ...updatedCard,
          last_rating: grade,
        };
      }),
    };
  });
  await writeSpacedRepetitionBlocks(next);
  return next;
};

/** @deprecated */
export const setCardReviewLevel = async (blockId: string, cardId: string, grade: any) => 
  submitCardReview(blockId, cardId, grade as Rating);
