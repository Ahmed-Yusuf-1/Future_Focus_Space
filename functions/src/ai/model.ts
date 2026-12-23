import { ApiError, GoogleGenAI, ThinkingLevel, type Part } from '@google/genai';
import * as logger from 'firebase-functions/logger';
import { defineSecret } from 'firebase-functions/params';
import { HttpsError, type CallableOptions } from 'firebase-functions/v2/https';
import { callableOptions } from '../caller';

const geminiKey = defineSecret('GEMINI_API_KEY');

/** Models retire. Set GEMINI_MODEL to move to another one without new code. */
const MODEL = process.env.GEMINI_MODEL || 'gemini-3.6-flash';

const ANSWER_WITHIN_MS = 50_000;

export const aiOptions: CallableOptions = {
  ...callableOptions,
  secrets: [geminiKey],
  memory: '512MiB',
  // A recording can be 8 MB, and each is held a few times over.
  concurrency: 10,
  // Two tries.
  timeoutSeconds: 120,
};

type Question<T> = {
  /** Fixed text. Nothing from a person ever goes in here. */
  instructions: string;
  /** What the person wrote or said. */
  input: Part[];
  schema: object;
  /** Turns the answer into what the app expects, or null when it is no use. */
  read: (answer: unknown) => T | null;
};

/** Asks Gemini for JSON, and only returns an answer that has the right shape. */
export async function ask<T>({
  instructions,
  input,
  schema,
  read,
}: Question<T>): Promise<T> {
  const gemini = new GoogleGenAI({
    apiKey: geminiKey.value(),
    httpOptions: {
      timeout: ANSWER_WITHIN_MS,
      retryOptions: { attempts: 2 },
    },
  });

  let text: string | undefined;
  try {
    const answer = await gemini.models.generateContent({
      model: MODEL,
      contents: [{ role: 'user', parts: input }],
      config: {
        systemInstruction: instructions,
        responseMimeType: 'application/json',
        responseJsonSchema: schema,
        thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        maxOutputTokens: 8192,
      },
    });
    text = answer.text;
    const refused = answer.promptFeedback?.blockReason;
    const finish = answer.candidates?.[0]?.finishReason;
    if (refused || finish === 'SAFETY' || finish === 'PROHIBITED_CONTENT')
      throw new HttpsError('invalid-argument', 'Gemini refused this.', {
        reason: 'refused',
      });
  } catch (error) {
    if (error instanceof HttpsError) throw error;
    // Only the kind of problem. The message can repeat what a person wrote.
    logger.error('Gemini did not answer', {
      model: MODEL,
      status:
        error instanceof ApiError
          ? error.status
          : String((error as Error)?.name),
    });
    throw new HttpsError('internal', 'The AI did not answer.');
  }

  try {
    const result = read(JSON.parse(text ?? ''));
    if (result) return result;
  } catch {
    // Not JSON. Handled like any other answer that is no use.
  }
  logger.error('Gemini gave an answer without the right shape', {
    model: MODEL,
    length: text?.length ?? 0,
  });
  throw new HttpsError('internal', 'The AI gave an answer that is no use.');
}
