import * as recall from '../recall/session';

jest.mock('../data/database', () => ({}));

const NOON = Date.UTC(2026, 11, 28, 12);
const question = (name, points = ['a', 'b']) => ({
  question: `${name}?`,
  answer: `${name}!`,
  points,
  concept: name,
});
const fresh = (names = ['light', 'water', 'sugar']) =>
  recall.begin(
    'Plants',
    { summary: 's', questions: names.map((name) => question(name)) },
    { weaknesses: [], isOld: false },
    NOON,
  );
const right = [true, true];
const partly = [true, false];
const none = [false, false];
const answer = (session, had, text = 'x') =>
  recall.check(recall.give(session, text, NOON), had, NOON);

test('one question after the other, each with its answer', () => {
  let session = fresh();
  expect(session.queue).toEqual([0, 1, 2]);
  // Nothing to compare before something was given.
  expect(recall.check(session, right, NOON)).toBe(session);
  session = recall.give(session, '  sun ', NOON);
  expect(session.given).toEqual({ text: 'sun' });
  // A second tap changes nothing.
  expect(recall.give(session, 'other', NOON)).toBe(session);
  session = recall.check(session, right, NOON);
  expect(session.queue).toEqual([1, 2]);
  expect(session.tries[0]).toEqual([{ text: 'sun', had: right }]);
});

test('only complete answers count, and only the first try', () => {
  let session = answer(fresh(), right);
  session = answer(session, partly);
  session = answer(session, none, null);
  expect(recall.isOver(session)).toBe(true);
  expect(recall.knownAtOnce(session)).toEqual([0]);
  expect(recall.missedAtFirst(session)).toEqual([1, 2]);

  session = recall.again(session, NOON);
  expect(session.queue).toEqual([1, 2]);
  session = answer(session, right);
  session = answer(session, partly);
  expect(recall.stillMissed(session)).toEqual([2]);
  expect(recall.missedAtFirst(session)).toEqual([1, 2]);
  session = answer(recall.again(session, NOON), right);
  expect(recall.stillMissed(session)).toEqual([]);
  expect(recall.again(session, NOON).queue).toEqual([]);
});

test('a question that was taken out does not count', () => {
  let session = recall.drop(fresh(), NOON);
  expect(session.queue).toEqual([1, 2]);
  session = answer(answer(session, right), right);
  expect(recall.knownAtOnce(session)).toEqual([1, 2]);
  expect(recall.missedAtFirst(session)).toEqual([]);
});

test('what was hard is remembered once', () => {
  let session = fresh(['Light', 'water']);
  session = answer(answer(session, none), right);
  session = { ...session, scores: { weaknesses: ['light', 'stroma'] } };
  expect(recall.whatWasHard(session)).toEqual(['Light', 'stroma']);
});

test('goes on where it was, and forgets what is over', () => {
  const half = answer(fresh(), right);
  const read = (session, now) =>
    recall.readRecall(JSON.stringify(session), now);
  const nextWeek = NOON + 7 * 24 * 60 * 60_000;
  expect(read(half, nextWeek)).toEqual(half);
  const done = answer(answer(half, right), right);
  expect(read(done, NOON + 60_000)).toEqual(done);
  expect(read(done, nextWeek)).toBeNull();
});

test('what is broken is not taken for a session', () => {
  const half = fresh();
  for (const text of [
    null,
    '',
    'null',
    '{}',
    '[1]',
    JSON.stringify({ ...half, questions: ['old?'] }),
    JSON.stringify({ ...half, tries: [] }),
    JSON.stringify({ ...half, queue: [9] }),
  ])
    expect(recall.readRecall(text, NOON)).toBeNull();
});
