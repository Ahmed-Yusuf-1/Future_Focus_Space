import { HttpsError } from 'firebase-functions/v2/https';

/**
 * What the app sends for the AI features. Everything is checked and cut to
 * size here, so the prompts only ever see plain, short text.
 */
export type Difficulty = 'Easy' | 'Medium' | 'Hard' | 'Expert';

export type QuizRequest = {
  topic: string;
  questions: number;
  difficulty: Difficulty;
  /** What this person found hard before. */
  weaknesses: string[];
  /** Their own notes, which the questions are then taken from. Can be empty. */
  notes: string;
};

export type RecallRequest = {
  topic: string;
  quiz: { question: string; answer: string }[];
  weaknesses: string[];
  /** The spoken explanation, m4a as base64. */
  audio: string;
};

export type PlanRequest = { notes: string };

const MAX_TOPIC = 200;
const MAX_NOTES = 5000;
/** About eight pages. */
const MAX_SOURCE = 20_000;
const MAX_QUESTIONS = 30;
/** Around six minutes. The app records one. */
const MAX_AUDIO = 8 * 1024 * 1024;

const refuse = (message: string): never => {
  throw new HttpsError('invalid-argument', message);
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Text without control characters, at most this long. */
function clean(value: unknown, limit: number): string {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\p{Cc}\p{Cf}]+/gu, ' ')
    .trim()
    .slice(0, limit);
}

/** The same, but line breaks stay, because notes are a list. */
const cleanLines = (value: unknown, limit: number): string =>
  typeof value === 'string'
    ? value
        .slice(0, limit)
        .split(/\r?\n/)
        .map((line) => clean(line, limit))
        .filter(Boolean)
        .join('\n')
    : '';

const cleanList = (value: unknown, count: number, limit: number): string[] =>
  Array.isArray(value)
    ? value
        .slice(0, count)
        .map((item) => clean(item, limit))
        .filter(Boolean)
    : [];

function readTopic(value: unknown): string {
  if (typeof value === 'string' && value.trim().length > MAX_TOPIC)
    refuse('The topic is too long.');
  return clean(value, MAX_TOPIC) || refuse('A topic is needed.');
}

export function readQuizRequest(data: unknown): QuizRequest {
  if (!isRecord(data)) return refuse('Nothing was sent.');
  const questions = Number(data.questions);
  if (
    !Number.isInteger(questions) ||
    questions < 1 ||
    questions > MAX_QUESTIONS
  )
    refuse(`Between 1 and ${MAX_QUESTIONS} questions are possible.`);
  const levels: Difficulty[] = ['Easy', 'Medium', 'Hard', 'Expert'];
  const difficulty =
    levels.find((level) => level === data.difficulty) ??
    refuse('Unknown difficulty.');
  return {
    topic: readTopic(data.topic),
    questions,
    difficulty,
    weaknesses: cleanList(data.weaknesses, 20, 100),
    notes: cleanLines(data.notes, MAX_SOURCE),
  };
}

export function readRecallRequest(data: unknown): RecallRequest {
  if (!isRecord(data)) return refuse('Nothing was sent.');
  const { audio } = data;
  if (typeof audio !== 'string' || !audio) return refuse('No recording.');
  if (audio.length > MAX_AUDIO) refuse('The recording is too long.');
  // Every m4a file says "ftyp" right after its first four bytes.
  const start = Buffer.from(audio.slice(0, 16), 'base64');
  if (start.toString('latin1', 4, 8) !== 'ftyp')
    refuse('This is not a recording from the app.');

  const quiz = (Array.isArray(data.quiz) ? data.quiz : [])
    .slice(0, MAX_QUESTIONS)
    .filter(isRecord)
    .map((item) => ({
      question: clean(item.question, 500),
      answer: clean(item.answer, 2000),
    }))
    .filter(({ question }) => question);
  if (quiz.length === 0) refuse('The quiz is missing.');

  return {
    topic: readTopic(data.topic),
    quiz,
    weaknesses: cleanList(data.weaknesses, 20, 100),
    audio,
  };
}

export function readPlanRequest(data: unknown): PlanRequest {
  const notes = cleanLines(isRecord(data) ? data.notes : null, MAX_NOTES);
  return { notes: notes || refuse('Notes are needed.') };
}

export type Report = {
  /** Where in the app it was. */
  place: 'quiz' | 'grade' | 'plan';
  reason: 'wrong' | 'offensive' | 'other';
  /** What the AI wrote. */
  content: string;
  comment: string;
};

export function readReport(data: unknown): Report {
  if (!isRecord(data)) return refuse('Nothing was sent.');
  const places: Report['place'][] = ['quiz', 'grade', 'plan'];
  const reasons: Report['reason'][] = ['wrong', 'offensive', 'other'];
  return {
    place: places.find((place) => place === data.place) ?? refuse('Where?'),
    reason: reasons.find((reason) => reason === data.reason) ?? refuse('Why?'),
    content: cleanLines(data.content, 4000) || refuse('What is it about?'),
    comment: clean(data.comment, 500),
  };
}
