import { httpsCallable } from 'firebase/functions';
import { functions } from '@/firebase/firebaseConfig';

/**
 * Everything the app asks its own server to do. The server decides what is
 * allowed, how often, and what the AI is told: see functions/src.
 */

function call<In, Out>(name: string, seconds: number) {
  const run = httpsCallable<In, Out>(functions, name, {
    timeout: seconds * 1000,
  });
  return async (data: In): Promise<Out> => (await run(data)).data;
}

export type Question = {
  question: string;
  answer: string;
  /** What a complete answer contains, to tick off. */
  points: string[];
  /** What it is about, in a word or three. */
  concept: string;
};
export type Quiz = { summary: string; questions: Question[] };
export type RecallScores = {
  quizscore: number;
  clarity: number;
  keywords: number;
  detail: number;
  weaknesses: string[];
  toImprove: string;
};

// The server gives the AI two tries, which takes up to two minutes.
const AI_SECONDS = 120;

export const createQuiz = call<
  {
    topic: string;
    questions: number;
    difficulty: string;
    weaknesses: string[];
    /** Their own notes. Without them it is what the AI knows. */
    notes: string;
  },
  Quiz
>('createQuiz', AI_SECONDS);

export const gradeExplanation = call<
  {
    topic: string;
    quiz: { question: string; answer: string }[];
    weaknesses: string[];
    /** m4a as base64. */
    audio: string;
  },
  RecallScores
>('gradeExplanation', AI_SECONDS);

export const planFocusSessions = call<{ notes: string }, { steps: string[] }>(
  'planFocusSessions',
  AI_SECONDS,
);

/** Tells the owner of the app that something the AI wrote is not right. */
export const reportAiAnswer = call<
  {
    place: 'quiz' | 'grade' | 'plan';
    reason: 'wrong' | 'offensive' | 'other';
    content: string;
    comment: string;
  },
  { success: true }
>('reportAiAnswer', 30);

export const inviteToSession = call<
  { receiverEmail: string; senderName: string },
  { inviteId: string }
>('createPomodoroInvite', 30);

export const deleteAccountAndData = call<
  Record<string, never>,
  { success: true }
>('deleteMyAccountAndData', 300);
