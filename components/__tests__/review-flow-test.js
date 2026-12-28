import React from 'react';
import { act, create } from 'react-test-renderer';
import { phone } from 'expo-sqlite';
import { useReview } from '../cards/useReview';
import { switchTo } from '../data/database';
import { addCard, addDeck, readDueCards } from '../data/decks';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
const mockAlert = jest.fn();
jest.mock('react-native/Libraries/Alert/Alert', () => ({
  __esModule: true,
  default: { alert: (...text) => mockAlert(...text) },
}));

let review, tree, deck;
function Page() {
  const now = useReview(deck);
  React.useLayoutEffect(() => {
    review = now;
  });
  return null;
}
/** Does something and waits until it is saved. */
const step = (change) =>
  act(async () => {
    await change?.();
    for (let turn = 0; turn < 200; turn++) await Promise.resolve();
  });
const reply = async (grade) => {
  await step(() => review.showAnswer());
  await step(() => review.answer(grade));
};
const question = () => review.card?.question;

let people = 0;
beforeEach(async () => {
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  mockAlert.mockClear();
  // Somebody new each time, so that nothing is left from the last test.
  await switchTo(`person${++people}`);
  deck = await addDeck('Biology');
  for (const name of ['one', 'two', 'three']) await addCard(deck, name, 'a');
  await step(() => {
    tree = create(<Page />);
  });
});
afterEach(async () => {
  await step(() => tree.unmount());
  await switchTo(null);
  phone.wipe();
});

test('goes through the cards and saves each answer', async () => {
  expect(review.status).toBe('ready');
  expect(question()).toBe('one');
  // Nothing can be answered before it was seen.
  await step(() => review.answer(3));
  expect(question()).toBe('one');

  await step(() => review.showAnswer());
  const shown = review.outcomes[4];
  await step(() => review.answer(4));
  expect(question()).toBe('two');
  const [saved] = (await readDueCards(deck, Infinity)).filter(
    (card) => card.question === 'one',
  );
  // Exactly what the button said.
  expect(saved.due).toBe(shown.due);
  expect(saved.scheduled_days).toBe(shown.scheduled_days);
});

test('shows a forgotten card again before it ends', async () => {
  await reply(1);
  await reply(4);
  await reply(4);
  expect(question()).toBe('one');
  await reply(4);
  expect(review.card).toBeNull();
  expect(review.sitting.answers).toHaveLength(3);
});

test('takes back an answer, also the last one', async () => {
  await reply(4);
  await reply(4);
  await reply(4);
  expect(review.card).toBeNull();
  await step(() => review.undo());
  expect(question()).toBe('three');
  await step(() => review.undo());
  expect(question()).toBe('two');
  const due = await readDueCards(deck);
  expect(due.map((card) => card.question)).toEqual(['two', 'three']);
  await reply(4);
  expect(question()).toBe('three');
});

test('an answer that cannot be saved is asked again', async () => {
  phone.failOn(/UPDATE cards/);
  await reply(4);
  expect(mockAlert).toHaveBeenCalledWith(
    'This answer was not saved',
    expect.any(String),
  );
  phone.failOn(null);
  await reply(4);
  await reply(4);
  expect(question()).toBe('one');
  await reply(4);
  expect(review.card).toBeNull();
  expect(await readDueCards(deck)).toEqual([]);
});

test('changing and deleting a card in the middle', async () => {
  await step(() => review.showAnswer());
  await step(() => review.rewrite('uno', 'b'));
  expect(review.card).toMatchObject({ question: 'uno', answer: 'b' });
  await step(() => review.answer(1));
  await step(() => review.drop());
  expect(question()).toBe('three');
  await step(() => review.undo());
  expect(question()).toBe('uno');
  expect(review.sitting.cards.map((card) => card.question)).toEqual([
    'uno',
    'three',
  ]);
});

test('a block that cannot be read is not taken for an empty one', async () => {
  phone.failOn(/FROM cards/);
  await step(() => review.reload());
  expect(review.status).toBe('failed');
  phone.failOn(null);
  await step(() => review.reload());
  expect(review.status).toBe('ready');
  expect(question()).toBe('one');
});
