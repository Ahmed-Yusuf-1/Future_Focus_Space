import { useCallback, useEffect, useState } from 'react';
import { readDueCards, saveReview, type Card } from '../data/decks';
import { tellNotSaved } from '../data/problem';
import { outcomesOf, type Grade, type Outcomes } from '../fsrsService';
import * as rules from './review';

type State = {
  sitting: rules.Sitting;
  card: Card | null;
  /** Once the answer is shown: what each button will do. */
  outcomes: Outcomes | null;
  /** When it was shown. The waiting times count from here. */
  seenAt: number;
  /** One more for every card that is put on the table, also the same again. */
  step: number;
};
type Past = { sitting: rules.Sitting; card: Card };

/** A sitting with the cards of one block, or of all when `blockId` is null. */
export function useReview(blockId: string | null) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>(
    'loading',
  );
  const [state, setState] = useState<State>({
    sitting: rules.begin([]),
    card: null,
    outcomes: null,
    seenAt: 0,
    step: 0,
  });
  const [past, setPast] = useState<Past[]>([]);

  /** Puts the next card on the table, or a certain one. */
  const put = useCallback(
    (sitting: rules.Sitting, card?: Card) =>
      setState(({ step }) => ({
        sitting,
        card: card ?? rules.currentOf(sitting, Date.now()),
        outcomes: null,
        seenAt: 0,
        step: step + 1,
      })),
    [],
  );

  const load = useCallback(
    () =>
      readDueCards(blockId, Date.now() + rules.LOOK_AHEAD).then(
        (cards) => {
          put(rules.begin(cards));
          setStatus('ready');
        },
        (error) => {
          console.warn('Could not read the due cards', error);
          setStatus('failed');
        },
      ),
    [blockId, put],
  );
  useEffect(() => {
    void load();
  }, [load]);

  const { sitting, card, outcomes } = state;
  const showAnswer = () => {
    if (!card || outcomes) return;
    const now = Date.now();
    setState({ ...state, outcomes: outcomesOf(card, now), seenAt: now });
  };

  /** Goes on at once. If it cannot be saved, the card comes back. */
  const answer = (grade: Grade) => {
    if (!card || !outcomes) return;
    const next = outcomes[grade];
    setPast((earlier) => [...earlier, { sitting, card }]);
    put(rules.answered(sitting, next, Date.now()));
    saveReview(next).catch((error) => {
      tellNotSaved('This answer', error);
      setState((now) => {
        const others = now.sitting.cards.filter(({ id }) => id !== card.id);
        const again = { ...now.sitting, cards: [...others, card] };
        return now.card
          ? { ...now, sitting: again }
          : { ...now, sitting: again, card, step: now.step + 1 };
      });
    });
  };

  /** Takes back the last answer. */
  const undo = () => {
    const last = past.at(-1);
    if (!last) return;
    setPast(past.slice(0, -1));
    put(last.sitting, last.card);
    saveReview(last.card).catch((error) => tellNotSaved('The change', error));
  };

  const skip = () => {
    if (card) put(rules.skip(sitting, card.id));
  };

  /** The text was changed. */
  const rewrite = (question: string, answerText: string) => {
    if (!card) return;
    const change = (one: Card) =>
      one.id === card.id ? { ...one, question, answer: answerText } : one;
    const inSitting = (all: rules.Sitting) => ({
      ...all,
      cards: all.cards.map(change),
    });
    setState({
      ...state,
      card: change(card),
      sitting: inSitting(sitting),
      outcomes: outcomes && {
        [1]: change(outcomes[1]),
        [2]: change(outcomes[2]),
        [3]: change(outcomes[3]),
        [4]: change(outcomes[4]),
      },
    });
    setPast((earlier) =>
      earlier.map((one) => ({
        sitting: inSitting(one.sitting),
        card: change(one.card),
      })),
    );
  };

  /** It was deleted. */
  const drop = () => {
    if (!card) return;
    const without = (all: rules.Sitting) => ({
      ...all,
      cards: all.cards.filter(({ id }) => id !== card.id),
      answers: all.answers.filter(({ id }) => id !== card.id),
    });
    setPast((earlier) =>
      earlier
        .filter((one) => one.card.id !== card.id)
        .map((one) => ({ ...one, sitting: without(one.sitting) })),
    );
    put(without(sitting));
  };

  return {
    status,
    reload: load,
    ...state,
    canUndo: past.length > 0,
    showAnswer,
    answer,
    undo,
    skip,
    rewrite,
    drop,
  };
}
