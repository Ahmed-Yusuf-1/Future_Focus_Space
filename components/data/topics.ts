import type { Question, Quiz } from '../server/calls';
import { change, read } from './database';

/** What was made for a topic in Active Recall, and what was hard about it. */

/** One entry for "Cells" and "cells ". */
export const topicKey = (topic: string) => topic.trim().toLowerCase();

/** Quizzes are only kept for times without a connection. */
const QUIZZES_KEPT = 200;

const list = (json: string | null | undefined): string[] =>
  json ? (JSON.parse(json) as string[]) : [];

export const saveQuiz = (topic: string, { summary, questions }: Quiz) =>
  change(async (db) => {
    await db.runAsync(
      `INSERT INTO topics (topic, summary, quiz, updated_at) VALUES (?, ?, ?, ?)
       ON CONFLICT (topic) DO UPDATE SET summary = excluded.summary,
         quiz = excluded.quiz, updated_at = excluded.updated_at`,
      topicKey(topic),
      summary,
      JSON.stringify(questions),
      Date.now(),
    );
    await db.runAsync(
      `UPDATE topics SET summary = NULL, quiz = NULL WHERE topic IN (
         SELECT topic FROM topics WHERE quiz IS NOT NULL
         ORDER BY updated_at DESC, rowid DESC LIMIT -1 OFFSET ?)`,
      QUIZZES_KEPT,
    );
  });

/** Whether it can be studied with. Up to version 1.0.4 there were no answers. */
export const isQuestion = (value: unknown): value is Question => {
  const item = value as Partial<Question> | null;
  return (
    typeof item?.question === 'string' &&
    typeof item.answer === 'string' &&
    typeof item.concept === 'string' &&
    Array.isArray(item.points)
  );
};

export const readQuiz = (topic: string) =>
  read(async (db): Promise<Quiz | null> => {
    const row = await db.getFirstAsync<{ summary: string; quiz: string }>(
      `SELECT summary, quiz FROM topics
       WHERE topic = ? AND summary IS NOT NULL AND quiz IS NOT NULL`,
      topicKey(topic),
    );
    if (!row) return null;
    const questions = (JSON.parse(row.quiz) as unknown[]).filter(isQuestion);
    return questions.length ? { summary: row.summary, questions } : null;
  });

export const saveWeaknessesHere = (topic: string, weaknesses: string[]) =>
  change((db) =>
    db.runAsync(
      `INSERT INTO topics (topic, weaknesses, updated_at) VALUES (?, ?, ?)
       ON CONFLICT (topic) DO UPDATE SET weaknesses = excluded.weaknesses`,
      topicKey(topic),
      JSON.stringify(weaknesses),
      Date.now(),
    ),
  );

export const readWeaknessesHere = (topic: string) =>
  read(async (db) =>
    list(
      (
        await db.getFirstAsync<{ weaknesses: string | null }>(
          'SELECT weaknesses FROM topics WHERE topic = ?',
          topicKey(topic),
        )
      )?.weaknesses,
    ),
  );
