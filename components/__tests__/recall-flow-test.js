import React from 'react';
import { act, create } from 'react-test-renderer';
import { phone } from 'expo-sqlite';
import { switchTo } from '../data/database';
import { readCards, readDecks } from '../data/decks';
import { readWeaknessesHere } from '../data/topics';
import { createQuiz } from '../server/calls';
import * as rules from '../recall/session';
import { useRecall } from '../recall/useRecall';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('../server/calls', () => ({ createQuiz: jest.fn() }));
jest.mock('@/firebase/firebaseConfig', () => ({ db: {} }));
jest.mock('firebase/firestore', () => ({}));
jest.mock('../session/session', () => ({ getSession: () => ({ user: null }) }));
jest.mock('react-native/Libraries/Alert/Alert', () => ({
  __esModule: true,
  default: { alert: jest.fn() },
}));

const question = (name) => ({
  question: `${name}?`,
  answer: `${name}!`,
  points: ['one', 'two'],
  concept: name,
});
const QUIZ = {
  summary: 's',
  questions: [question('light'), question('sugar')],
};
const WISH = { topic: ' Plants ', questions: 2, difficulty: 'Easy', notes: '' };

let page, tree;
function Page() {
  const now = useRecall();
  React.useLayoutEffect(() => {
    page = now;
  });
  return null;
}
const step = async (change) => {
  let result;
  await act(async () => {
    result = await change?.();
    for (let turn = 0; turn < 300; turn++) await Promise.resolve();
  });
  return result;
};
const open = () =>
  step(() => {
    tree = create(<Page />);
  });
const close = () => step(() => tree.unmount());
const reply = async (had, text = 'x') => {
  await step(() => page.step((now, at) => rules.give(now, text, at)));
  await step(() => page.step((now, at) => rules.check(now, had, at)));
};

let people = 0;
beforeEach(async () => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  createQuiz.mockReset().mockResolvedValue(QUIZ);
  // Somebody new each time, so that nothing is left from the last test.
  await switchTo(`person${++people}`);
  await open();
});
afterEach(async () => {
  await close();
  await switchTo(null);
  phone.wipe();
});

test('leaving in the middle loses nothing', async () => {
  expect(page).toMatchObject({ isKnown: true, recall: null });
  expect(await step(() => page.create(WISH))).toBeNull();
  expect(page.recall.topic).toBe('Plants');
  await reply([true, true]);
  await step(() => page.step((now, at) => rules.give(now, 'half', at)));
  await close();
  await open();
  expect(page.recall.queue).toEqual([1]);
  expect(page.recall.given).toEqual({ text: 'half' });
});

test('what was missed is kept for the next quiz and as flashcards', async () => {
  await step(() => page.create(WISH));
  await reply([true, true]);
  await reply([true, false]);
  expect(await readWeaknessesHere('plants')).toEqual(['sugar']);
  await step(() => page.keepMissed());
  const [deck] = await readDecks();
  expect(deck).toMatchObject({ name: 'Plants', cardCount: 1, dueCount: 0 });
  expect(page.recall.keptIn).toBe(deck.id);
  const cards = await readCards(deck.id, { search: '', limit: 9 });
  expect(cards).toMatchObject([{ question: 'sugar?', answer: 'sugar!' }]);

  await step(() => page.end());
  await step(() => page.create(WISH));
  expect(createQuiz).toHaveBeenLastCalledWith(
    expect.objectContaining({ topic: 'Plants', weaknesses: ['sugar'] }),
  );
});

test('without a connection it uses the questions from last time', async () => {
  createQuiz.mockRejectedValueOnce(new Error('offline'));
  expect(await step(() => page.create(WISH))).toMatch(/could not make a quiz/);
  expect(page.recall).toBeNull();

  await step(() => page.create(WISH));
  await step(() => page.end());
  createQuiz.mockRejectedValue(new Error('offline'));
  expect(await step(() => page.create(WISH))).toBeNull();
  expect(page.recall).toMatchObject({ isOld: true, topic: 'Plants' });

  // Not for notes: those questions would be about something else.
  await step(() => page.end());
  const wrong = await step(() => page.create({ ...WISH, notes: 'mine' }));
  expect(wrong).toMatch(/could not make a quiz/);
});

test('a quiz for somebody who has left is not shown to the next one', async () => {
  let arrive;
  createQuiz.mockReturnValue(new Promise((resolve) => (arrive = resolve)));
  let creating;
  await step(() => {
    creating = page.create(WISH);
  });
  await switchTo('bob');
  arrive(QUIZ);
  await step(() => creating);
  await close();
  await open();
  expect(page.recall).toBeNull();
});
