/**
 * FSRS (Free Spaced Repetition Scheduler) Service
 * This service implements the FSRS v6 algorithm logic.
 */

import { 
  fsrs, 
  Rating, 
  generatorParameters, 
  Card, 
  FSRS, 
  State
} from 'ts-fsrs';
import { SpacedRepetitionCard, CardState } from './spacedRepetitionStorage';

/**
 * Initialize FSRS with default v6 parameters.
 * enable_fuzz: true - Scatters due dates slightly to prevent clumping.
 */
const params = generatorParameters({
  enable_fuzz: true, 
  request_retention: 0.9,
});

const f: FSRS = fsrs(params);

/**
 * Maps our Storage Card format to the ts-fsrs Card format
 * Using high-resolution Unix timestamps (ms) for precision.
 */
const mapToFSRSCard = (card: SpacedRepetitionCard): Card => {
  return {
    due: new Date(card.due),
    stability: card.stability,
    difficulty: card.difficulty,
    elapsed_days: card.elapsed_days,
    scheduled_days: card.scheduled_days,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state as number as State,
    last_review: card.last_review ? new Date(card.last_review) : undefined,
    learning_steps: card.learning_steps,
  };
};

/**
 * Maps the ts-fsrs Card result back to our Storage Card format.
 * Returns timestamps as high-resolution Unix epoch milliseconds.
 */
const mapFromFSRSCard = (
  originalCard: SpacedRepetitionCard, 
  updatedFSRSCard: Card
): SpacedRepetitionCard => {
  return {
    ...originalCard,
    due: updatedFSRSCard.due.getTime(), // Unix Milliseconds
    stability: updatedFSRSCard.stability,
    difficulty: updatedFSRSCard.difficulty,
    elapsed_days: updatedFSRSCard.elapsed_days,
    scheduled_days: updatedFSRSCard.scheduled_days,
    reps: updatedFSRSCard.reps,
    lapses: updatedFSRSCard.lapses,
    state: updatedFSRSCard.state as number as CardState,
    last_review: updatedFSRSCard.last_review?.getTime(), // Unix Milliseconds
    learning_steps: updatedFSRSCard.learning_steps,
  };
};

/**
 * Calculates the next review state for a card based on the user's rating.
 */
export const calculateNextReviewState = (
  card: SpacedRepetitionCard, 
  grade: Rating
): SpacedRepetitionCard => {

  if (grade === Rating.Manual){
    throw new Error("Manual is not supported for this review calculation")
  }

  const fsrsCard = mapToFSRSCard(card);
  const now = new Date();
  const schedulingCards = f.repeat(fsrsCard, now);
  const result = schedulingCards[grade];
  
  return mapFromFSRSCard(card, result.card);
};

/**
 * Predicts the next review intervals for all 4 ratings with Fuzzing enabled.
 */
export const getNextReviewIntervals = (card: SpacedRepetitionCard) => {
  const fsrsCard = mapToFSRSCard(card);
  const now = new Date();
  const schedulingCards = f.repeat(fsrsCard, now);

  const formatInterval = (date: Date) => {
    const diffMs = date.getTime() - now.getTime();
    const diffMins = Math.round(diffMs / (1000 * 60));
    
    if (diffMins < 60) return `${Math.max(1, diffMins)}m`;
    if (diffMins < 1440) return `${Math.round(diffMins / 60)}h`;
    
    const diffDays = Math.round(diffMs / (1000 * 60 * 60 * 24));
    return `${Math.max(1, diffDays)}d`;
  };

  return {
    [Rating.Again]: formatInterval(schedulingCards[Rating.Again].card.due),
    [Rating.Hard]: formatInterval(schedulingCards[Rating.Hard].card.due),
    [Rating.Good]: formatInterval(schedulingCards[Rating.Good].card.due),
    [Rating.Easy]: formatInterval(schedulingCards[Rating.Easy].card.due),
  };
};

export { Rating };
