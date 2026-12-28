import { Timestamp, getFirestore } from 'firebase-admin/firestore';
import * as logger from 'firebase-functions/logger';
import { HttpsError, onCall } from 'firebase-functions/v2/https';
import {
  callableOptions,
  confirmedCallerOf,
  countCall,
  perDay,
  perDayForAll,
  perMinute,
  type Caller,
} from '../caller';
import {
  readPlanRequest,
  readQuizRequest,
  readRecallRequest,
  readReport,
  type Difficulty,
} from './input';
import { aiOptions } from './model';
import { gradeRecall, makePlan, makeQuiz } from './tasks';

/** What a day of AI may cost at most. Several times more than normal use. */
const DAILY_LIMIT_FOR_ALL = Number(process.env.AI_DAILY_LIMIT) || 1500;

const countAiCall = (caller: Caller): Promise<void> =>
  countCall(caller, [
    perMinute('ai', caller.uid, 10),
    perDay('ai', caller.uid, 60),
    perDayForAll('ai', DAILY_LIMIT_FOR_ALL),
  ]);

/** Topic in, summary and questions with their answers out. */
export const createQuiz = onCall(aiOptions, async (request) => {
  const caller = await confirmedCallerOf(request);
  const wanted = readQuizRequest(request.data);
  await countAiCall(caller);
  return makeQuiz(wanted);
});

/** Quiz answers and a spoken explanation in, scores and weak spots out. */
export const gradeExplanation = onCall(aiOptions, async (request) => {
  const caller = await confirmedCallerOf(request);
  const given = readRecallRequest(request.data);
  await countAiCall(caller);
  return gradeRecall(given);
});

/** Notes in, steps for the next focus sessions out. */
export const planFocusSessions = onCall(aiOptions, async (request) => {
  const caller = await confirmedCallerOf(request);
  const wanted = readPlanRequest(request.data);
  await countAiCall(caller);
  return makePlan(wanted);
});

const HALF_A_YEAR = 182 * 24 * 60 * 60 * 1000;

/**
 * Somebody says that an answer of the AI is wrong or offensive. Google Play
 * asks for this. It is kept without a name, for the owner to read in the
 * console, and deletes itself.
 */
export const reportAiAnswer = onCall(callableOptions, async (request) => {
  const caller = await confirmedCallerOf(request);
  const report = readReport(request.data);
  await countCall(caller, [
    perDay('report', caller.uid, 20),
    perDayForAll('report', 1000),
  ]);
  const now = Date.now();
  await getFirestore()
    .collection('_ai_reports')
    .add({
      ...report,
      createdAt: Timestamp.fromMillis(now),
      expiresAt: Timestamp.fromMillis(now + HALF_A_YEAR),
    });
  logger.warn('An answer of the AI was reported', {
    place: report.place,
    reason: report.reason,
  });
  return { success: true };
});

// ---------------------------------------------------------------------------
// App versions up to 1.0.4 send their own instructions. Those are not used any
// more: what the person entered is taken out of them, checked, and answered
// like above. Delete these two once nobody uses those versions.
// ---------------------------------------------------------------------------

const after = (value: unknown, start: string): string | null =>
  typeof value === 'string' && value.startsWith(start)
    ? value.slice(start.length)
    : null;

const found = (value: unknown, pattern: RegExp): string =>
  (typeof value === 'string'
    ? pattern.exec(value.slice(0, 6000))?.[1]
    : null) ?? '';

const names = (value: string): string[] =>
  value.split(',').map((name) => name.trim());

export const generateContentProxy = onCall(aiOptions, async (request) => {
  const caller = await confirmedCallerOf(request);
  const { prompt, systemInstruction } = request.data ?? {};

  const topic = after(prompt, 'User Topic: ');
  if (topic !== null) {
    const wanted = readQuizRequest({
      topic,
      questions: found(systemInstruction, /\((\d{1,2}) questions,/) || 10,
      difficulty: (found(systemInstruction, / questions, (\w+) level/) ||
        'Medium') as Difficulty,
      weaknesses: names(
        found(systemInstruction, /following user weaknesses: ([^\n]*?)\./),
      ),
    });
    await countAiCall(caller);
    const { summary, questions } = await makeQuiz(wanted);
    const quiz = questions.map(({ question }) => question);
    return { text: JSON.stringify({ summary, quiz }) };
  }

  const notes = after(prompt, 'Pomodoro to-do notes:\n');
  if (notes !== null) {
    const wanted = readPlanRequest({ notes });
    await countAiCall(caller);
    const { steps } = await makePlan(wanted);
    // Without the dash, these versions take "25 min: read" for step 25.
    const plan = steps.map((step) => `- ${step}`).join('\n');
    return { text: JSON.stringify({ plan }) };
  }

  throw new HttpsError('invalid-argument', 'Update the app to use this.');
});

export const evaluateScoreProxy = onCall(aiOptions, async (request) => {
  const caller = await confirmedCallerOf(request);
  const { prompt, audio, systemInstruction } = request.data ?? {};
  let answers: { question?: unknown; user_answer?: unknown }[] = [];
  try {
    const sent = JSON.parse(after(prompt, 'User Quiz Data: ') ?? '{}');
    if (Array.isArray(sent?.quiz_submission)) answers = sent.quiz_submission;
  } catch {
    // Refused below, because the quiz is missing.
  }
  const given = readRecallRequest({
    // These versions do not send the topic. The questions show it.
    topic: 'the topic of the quiz',
    quiz: answers.map((item) => ({
      question: item?.question,
      answer: item?.user_answer,
    })),
    weaknesses: names(
      found(systemInstruction, /Focusing on these areas: ([^\n]*?)\. Grade/),
    ),
    audio,
  });
  await countAiCall(caller);
  return { text: JSON.stringify(await gradeRecall(given)) };
});
