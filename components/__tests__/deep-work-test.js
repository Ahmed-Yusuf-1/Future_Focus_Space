import {
  begin,
  checkGoal,
  finish,
  keepForLater,
  letGo,
  NOTHING,
  readDeepWork,
} from '../deepWork/rules';

const NOON = Date.UTC(2026, 11, 28, 12);
const running = begin(NOTHING, '  Finish   the report ', 90, NOON);

test('it begins with one thing', () => {
  expect(checkGoal('   ')).toMatch(/one thing/);
  expect(checkGoal('Read')).toBeNull();
  expect(running).toMatchObject({
    goal: 'Finish the report',
    length: 90,
    startedAt: NOON,
  });
});

test('what is not done stays the thing to work on', () => {
  const notYet = finish(running, 90, false, NOON + 9e6);
  expect(notYet).toMatchObject({ goal: 'Finish the report', startedAt: null });
  expect(notYet.past[0].isDone).toBe(false);
  const done = finish(begin(notYet, notYet.goal, 60, NOON + 1e7), 60, true, 0);
  expect(done.goal).toBe('');
  expect(done.past).toEqual([
    { at: NOON + 1e7, minutes: 60, goal: 'Finish the report', isDone: true },
    { at: NOON, minutes: 90, goal: 'Finish the report', isDone: true },
  ]);
});

test('only the last sessions are kept', () => {
  let now = NOTHING;
  for (let count = 0; count < 30; count++)
    now = finish(begin(now, `${count}`, 60, count), 60, true, count);
  expect(now.past).toHaveLength(20);
  expect(now.past[0].goal).toBe('29');
});

test('thoughts wait until they are ticked off, also over sessions', () => {
  let now = keepForLater(running, { id: 'a', text: ' call  Ben ' });
  now = keepForLater(now, { id: 'b', text: 'Milk' });
  expect(keepForLater(now, { id: 'c', text: '  ' })).toBe(now);
  now = finish(now, 90, true, NOON);
  expect(now.later.map(({ text }) => text)).toEqual(['call Ben', 'Milk']);
  expect(letGo(now, 'a').later).toEqual([{ id: 'b', text: 'Milk' }]);
});

test('what was saved is read again, without what is broken', () => {
  const now = finish(
    keepForLater(running, { id: 'a', text: 'Milk' }),
    90,
    false,
    NOON,
  );
  expect(readDeepWork(JSON.stringify(now))).toEqual(now);
  for (const text of [null, '', 'null', '{', '7'])
    expect(readDeepWork(text)).toEqual(NOTHING);
  expect(
    readDeepWork(
      JSON.stringify({ goal: 7, length: 45, later: [null, {}], past: 'x' }),
    ),
  ).toEqual(NOTHING);
});
