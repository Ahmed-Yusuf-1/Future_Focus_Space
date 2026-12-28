import { useEffect, useState } from 'react';
import { currentPerson } from '../data/database';
import { keepAsCards } from '../data/decks';
import { tellNotSaved } from '../data/problem';
import { forget, readSaved, save } from '../data/saved';
import { readQuiz, saveQuiz } from '../data/topics';
import { tomorrow } from '../fsrsService';
import { createQuiz, type RecallScores } from '../server/calls';
import { explainServerProblem } from '../server/serverProblem';
import { loadWeaknesses, saveWeaknesses } from '../studyHistory';
import * as rules from './session';

const KEY = 'recall';

export type Wish = {
  topic: string;
  questions: number;
  difficulty: string;
  notes: string;
};

/** The session with a topic. It is saved after every step. */
export function useRecall() {
  const [recall, setRecall] = useState<rules.Recall | null>(null);
  const [isKnown, setIsKnown] = useState(false);

  useEffect(() => {
    readSaved(KEY)
      .then((text) => setRecall(rules.readRecall(text, Date.now())))
      .catch((error) => console.warn('Could not read the session', error))
      .finally(() => setIsKnown(true));
  }, []);

  const put = (next: rules.Recall | null) => {
    setRecall(next);
    (next ? save({ [KEY]: JSON.stringify(next) }) : forget(KEY)).catch(
      (error) => tellNotSaved('This step', error),
    );
  };

  /** Returns what went wrong, or null. */
  const create = async (wish: Wish): Promise<string | null> => {
    const person = currentPerson();
    const topic = wish.topic.trim();
    const weaknesses = await loadWeaknesses(topic);
    const start = (quiz: Parameters<typeof rules.begin>[1], isOld: boolean) => {
      // Not for somebody who has signed in in the meantime.
      if (currentPerson() !== person) return;
      put(rules.begin(topic, quiz, { weaknesses, isOld }, Date.now()));
    };
    try {
      const made = await createQuiz({ ...wish, topic, weaknesses });
      start(made, false);
      // Only for times without a connection. Not from notes, which change.
      if (!wish.notes.trim())
        saveQuiz(topic, made).catch((error) =>
          console.warn('Quiz not kept', error),
        );
      return null;
    } catch (error) {
      const lastTime = wish.notes.trim()
        ? null
        : await readQuiz(topic).catch(() => null);
      if (lastTime) {
        start(lastTime, true);
        return null;
      }
      return explainServerProblem(
        error,
        'We could not make a quiz. Please try again.',
      );
    }
  };

  /** Applies a rule. When the last question is done, what was hard is kept. */
  const step = (
    change: (recall: rules.Recall, now: number) => rules.Recall,
  ) => {
    if (!recall) return;
    const next = change(recall, Date.now());
    if (next === recall) return;
    put(next);
    const hasResult = next.tries.some((all) => all.length > 0);
    if (rules.isOver(next) && !rules.isOver(recall) && hasResult)
      // Not waited for: without a connection it only finishes later.
      void saveWeaknesses(next.topic, rules.whatWasHard(next));
  };

  const setScores = (scores: RecallScores) => {
    if (!recall) return;
    const next = { ...recall, scores, at: Date.now() };
    put(next);
    void saveWeaknesses(next.topic, rules.whatWasHard(next));
  };

  /** The missed ones become flashcards for tomorrow. */
  const keepMissed = async () => {
    if (!recall) return;
    const cards = rules
      .missedAtFirst(recall)
      .map((place) => recall.questions[place]);
    try {
      const now = Date.now();
      const keptIn = await keepAsCards(recall.topic, cards, tomorrow(now));
      put({ ...recall, keptIn, at: now });
    } catch (error) {
      tellNotSaved('The flashcards', error);
    }
  };

  return {
    recall,
    isKnown,
    create,
    step,
    setScores,
    keepMissed,
    end: () => put(null),
  };
}
