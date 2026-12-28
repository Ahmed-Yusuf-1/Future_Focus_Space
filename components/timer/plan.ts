import { useEffect, useState } from 'react';
import { currentPerson } from '../data/database';
import { tellNotSaved } from '../data/problem';
import { readSaved, save } from '../data/saved';

/** What someone wants to do in their sessions. It stays until they change it. */
export type Plan = {
  /** What they wrote themself. */
  notes: string;
  steps: { text: string; isDone: boolean }[];
  /** Whether AI made the steps of it. */
  isFromAi: boolean;
};
const KEY = 'timerPlan';
const NOTHING: Plan = { notes: '', steps: [], isFromAi: false };

function readPlan(text: string | null): Plan {
  try {
    const { notes, steps, isFromAi } = JSON.parse(text ?? '');
    if (typeof notes !== 'string' || !Array.isArray(steps)) return NOTHING;
    return {
      notes,
      steps: steps.filter((step) => typeof step?.text === 'string'),
      isFromAi: isFromAi === true,
    };
  } catch {
    return NOTHING;
  }
}

export const toSteps = (texts: string[]): Plan['steps'] =>
  texts.map((text) => ({ text, isDone: false }));

/** One step for each line, without the signs that people put in front. */
export const stepsFrom = (notes: string) =>
  toSteps(
    notes
      .split('\n')
      .map((line) => line.replace(/^\s*(?:[-*•–]+|\d+[.)])\s+/, '').trim())
      .filter(Boolean),
  );

export function usePlan() {
  const [plan, setPlan] = useState(NOTHING);

  useEffect(() => {
    let isHere = true;
    readSaved(KEY)
      .then((text) => isHere && setPlan(readPlan(text)))
      .catch((error) => console.warn('Could not read the plan', error));
    return () => {
      isHere = false;
    };
  }, []);

  const put = (next: Plan) => {
    setPlan(next);
    if (currentPerson() === null) return;
    save({ [KEY]: JSON.stringify(next) }).catch((error) =>
      tellNotSaved('Your plan', error),
    );
  };
  /** What was ticked off stays so while the rest of the list changes. */
  const change = ({ notes, steps, isFromAi }: Partial<Plan>) => {
    const done = plan.steps.filter((step) => step.isDone);
    put({
      notes: notes ?? plan.notes,
      steps:
        steps?.map(({ text }) => ({
          text,
          isDone: done.some((step) => step.text === text),
        })) ?? plan.steps,
      isFromAi: isFromAi ?? plan.isFromAi,
    });
  };
  const toggle = (place: number) =>
    put({
      ...plan,
      steps: plan.steps.map((step, at) =>
        at === place ? { ...step, isDone: !step.isDone } : step,
      ),
    });

  return { plan, change, toggle };
}
