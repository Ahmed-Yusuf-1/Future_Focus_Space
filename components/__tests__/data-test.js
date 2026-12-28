import AsyncStorage from '@react-native-async-storage/async-storage';
import { phone } from 'expo-sqlite';
import * as fs from 'fs';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

const DECKS = '@focus_space_spaced_repetition_blocks_v1';
const EVENTS = 'calendar.events.v1';
const old = (key) => AsyncStorage.getItem(key);

let data;
/** Opens the app: every module starts again, only what was saved is left. */
async function openApp(person = null) {
  phone.closeApp();
  jest.resetModules();
  // The same storage as before, not a new one.
  jest.doMock('@react-native-async-storage/async-storage', () => AsyncStorage);
  data = {
    ...require('../data/database'),
    ...require('../data/decks'),
    ...require('../data/events'),
    ...require('../data/topics'),
    ...require('../data/activity'),
    ...require('../data/saved'),
  };
  if (person) await data.switchTo(person);
}

const biology = {
  id: 'e1',
  title: 'Biology',
  dateKey: '2026-12-30',
  time: '14:30',
  durationMinutes: 45,
  technique: 'Active Recall',
  techniqueSummary: null,
  notes: 'Chapter 2',
};
const oldCard = {
  id: '1760000000000-abc',
  question: 'What is ATP?',
  answer: 'Energy',
  due: 1760000000000,
  stability: 3.2,
  difficulty: 5.1,
  elapsed_days: 2,
  scheduled_days: 3,
  reps: 4,
  lapses: 1,
  state: 2,
  learning_steps: 0,
  last_review: 1759700000000,
  last_rating: 3,
};
const oldDecks = JSON.stringify([
  { id: '1750000000000-x', name: 'Biology', cards: [oldCard] },
  { id: '1750000000001-y', name: "O'Neill; DROP TABLE decks", cards: [] },
]);

beforeEach(async () => {
  phone.wipe();
  jest.restoreAllMocks();
  jest.spyOn(console, 'warn').mockImplementation(() => {});
  await AsyncStorage.clear();
});

const inApp = (minutes) => ({
  sessions: 0,
  focusMinutes: 0,
  minutesInApp: minutes,
});

describe('decks', () => {
  beforeEach(() => openApp('ann'));

  test('keep their cards, also after the app was closed', async () => {
    const deck = await data.addDeck('  Biology ');
    await data.addCard(deck, ' What is ATP? ', 'Energy');
    await openApp('ann');
    expect(await data.readDecks()).toMatchObject([
      { id: deck, name: 'Biology', cardCount: 1, dueCount: 1 },
    ]);
    expect(await data.readDueCards(deck)).toMatchObject([
      {
        question: 'What is ATP?',
        answer: 'Energy',
        state: 0,
        last_review: null,
      },
    ]);
  });

  test('take a card away until it is due again, and can take that back', async () => {
    const deck = await data.addDeck('Biology');
    await data.addCard(deck, 'q', 'a');
    const [card] = await data.readDueCards(deck);
    expect(await data.countDueCards()).toBe(1);
    // Changed while the review was open: the new text stays.
    await data.editCard(card.id, 'better', ' answer ');
    const due = Date.now() + 60_000;
    await data.saveReview({ ...card, due, reps: 1, last_rating: 4 });
    expect(await data.readDueCards(deck)).toEqual([]);
    expect(await data.countDueCards()).toBe(0);
    expect(await data.readDeck(deck)).toMatchObject({
      cardCount: 1,
      dueCount: 0,
      nextDue: due,
    });
    expect(await data.readDueCards(deck, due)).toMatchObject([
      { question: 'better', answer: 'answer', reps: 1, last_rating: 4 },
    ]);

    await data.saveReview(card);
    expect(await data.readDueCards(null)).toMatchObject([
      { id: card.id, question: 'better', reps: 0, last_rating: null },
    ]);
  });

  test('take their cards with them when they are deleted', async () => {
    const deck = await data.addDeck('Biology');
    await data.addCard(deck, 'q', 'a');
    await data.deleteDeck(deck);
    expect(await data.readDecks()).toEqual([]);
    const left = await data.read((db) => db.getAllAsync('SELECT * FROM cards'));
    expect(left).toEqual([]);
    expect(await data.readDeck(deck)).toBeNull();
    // A card for a deck that is gone is an error, not a lost card.
    await expect(data.addCard(deck, 'q', 'a')).rejects.toThrow();
  });

  test('do not lose anything when many changes come at once', async () => {
    const deck = await data.addDeck('Biology');
    await Promise.all(
      Array.from({ length: 50 }, (_, i) => data.addCard(deck, `q${i}`, 'a')),
    );
    expect((await data.readDecks())[0].cardCount).toBe(50);
  });

  test('are reviewed one by one or all together', async () => {
    const biology = await data.addDeck('Biology');
    const law = await data.addDeck('Law');
    await data.addCard(biology, 'cell', 'a');
    await data.addCard(law, 'contract', 'a');
    const questions = async (deck) =>
      (await data.readDueCards(deck)).map((card) => card.question);
    expect(await questions(law)).toEqual(['contract']);
    expect(await questions(null)).toEqual(['cell', 'contract']);
  });

  test('find, change and delete their cards', async () => {
    const deck = await data.addDeck('Biology');
    await data.renameDeck(deck, ' Maths ');
    expect((await data.readDeck(deck)).name).toBe('Maths');
    await data.addCard(deck, 'What is 50% of 4?', 'Two');
    await data.addCard(deck, 'What is 5000 : 2?', '2500');
    await data.addCard(deck, 'a_b', 'back\\slash');
    const find = async (search, limit = 10) =>
      (await data.readCards(deck, { search, limit })).map(
        (card) => card.question,
      );
    expect(await find('')).toEqual([
      'a_b',
      'What is 5000 : 2?',
      'What is 50% of 4?',
    ]);
    expect(await find('', 2)).toHaveLength(2);
    expect(await find(' two ')).toEqual(['What is 50% of 4?']);
    // Signs that mean something in a search are only signs.
    expect(await find('50%')).toEqual(['What is 50% of 4?']);
    expect(await find('_')).toEqual(['a_b']);
    expect(await find('\\')).toEqual(['a_b']);
    expect(await find("'")).toEqual([]);

    const [card] = await data.readCards(deck, { search: 'two', limit: 1 });
    await data.deleteCard(card.id);
    expect(await find('two')).toEqual([]);
  });
});

test('missed questions go into one block for their topic', async () => {
  await openApp('ann');
  const due = Date.now() + 60_000;
  const cards = [
    { question: 'q1', answer: 'a1' },
    { question: 'q2', answer: 'a2' },
  ];
  const deck = await data.keepAsCards(' Cells ', cards, due);
  // Again the next day, with one more.
  const again = [...cards, { question: 'q3', answer: 'a3' }];
  expect(await data.keepAsCards('cells', again, due)).toBe(deck);
  expect(await data.readDecks()).toMatchObject([
    { id: deck, name: 'Cells', cardCount: 3, dueCount: 0, nextDue: due },
  ]);
});

describe('when something goes wrong', () => {
  beforeEach(() => openApp('ann'));

  test('reading fails instead of showing nothing', async () => {
    await data.addDeck('Biology');
    phone.failOn(/FROM decks/);
    await expect(data.readDecks()).rejects.toThrow('full');
    phone.failOn(null);
    expect(await data.readDecks()).toHaveLength(1);
  });

  test('a change that fails halfway changes nothing', async () => {
    await data.save({ a: '1', b: '1' });
    await expect(
      data.change(async (db) => {
        await db.runAsync("UPDATE saved SET value = '2' WHERE key = 'a'");
        throw new Error('closed');
      }),
    ).rejects.toThrow('closed');
    expect(await data.readSaved('a')).toBe('1');
    // And the next one works.
    await data.save({ a: '3' });
    expect(await data.readSaved('a')).toBe('3');
  });

  test('a database that does not open is tried again', async () => {
    await openApp('ann');
    phone.failOn(/OPEN/);
    await expect(data.readDecks()).rejects.toThrow();
    phone.failOn(null);
    expect(await data.readDecks()).toEqual([]);
  });

  test('nobody reads or writes while nobody is signed in', async () => {
    await data.switchTo(null);
    await expect(data.readDecks()).rejects.toThrow('Nobody');
    await expect(data.addDeck('Biology')).rejects.toThrow('Nobody');
  });
});

describe('several people on one phone', () => {
  test('never see what belongs to the other', async () => {
    await openApp('ann');
    await data.addDeck('Biology');
    await data.saveTimer(null, [
      { id: 'one-25', endedAt: Date.now(), minutes: 25 },
    ]);
    await data.switchTo(null);
    await data.switchTo('bob');
    expect(await data.readDecks()).toEqual([]);
    expect(await data.readFocusMinutes()).toBe(0);
    await data.addDeck('Law');
    await data.switchTo(null);
    await data.switchTo('ann');
    expect(await data.readDecks()).toMatchObject([{ name: 'Biology' }]);
    expect(await data.readFocusMinutes()).toBe(25);
  });

  test('keep work with the person who started it', async () => {
    await openApp('ann');
    const adding = data.addDeck('Biology');
    await data.switchTo(null);
    await data.switchTo('bob');
    await adding;
    expect(await data.readDecks()).toEqual([]);
    await data.switchTo('ann');
    expect(await data.readDecks()).toHaveLength(1);
  });

  test('screens forget what they remember, except for a guest who signs in', async () => {
    await openApp();
    const forget = jest.fn();
    data.onPersonChanged(forget);
    await data.switchTo('guest');
    forget.mockClear();
    await data.switchTo('ann');
    expect(forget).not.toHaveBeenCalled();
    await data.switchTo(null);
    await data.switchTo('bob');
    expect(forget).toHaveBeenCalled();
  });
});

describe('from trying the timer to an account', () => {
  const asGuest = async () => {
    await openApp('ann');
    await data.saveTimer(null, [
      { id: 'one-100', endedAt: Date.now(), minutes: 100 },
    ]);
    await data.save({ timer: 'old' });
    await openApp('guest');
    await data.saveTimer(null, [
      { id: 'one-25', endedAt: Date.now(), minutes: 25 },
    ]);
    await data.save({ timer: 'running' });
  };
  const expectBoth = async () => {
    expect(await data.readFocusMinutes()).toBe(125);
    expect(await data.readSaved('timer')).toBe('running');
    // A new guest starts with nothing.
    await data.switchTo(null);
    await data.switchTo('guest');
    expect(await data.readFocusMinutes()).toBe(0);
    // And it is not counted a second time.
    await openApp('ann');
    expect(await data.readFocusMinutes()).toBe(125);
  };

  test('takes the timer and the minutes along', async () => {
    await asGuest();
    await data.switchTo('ann');
    await expectBoth();
  });

  test.each([
    ['reading what the guest did', /SELECT \* FROM focus_sessions/],
    ['copying it', /INTO focus_sessions/],
    ['finishing the copy', /COMMIT/],
  ])('loses nothing when it fails at %s', async (_, pattern) => {
    await asGuest();
    phone.failOn(pattern);
    await data.switchTo('ann');
    await data.readSaved('timer').catch(() => {});
    phone.failOn(null);
    await openApp('ann');
    await expectBoth();
  });

  test('loses nothing when it closes before the guest was deleted', async () => {
    await asGuest();
    AsyncStorage.removeItem.mockRejectedValueOnce(new Error('closed'));
    await data.switchTo('ann');
    await data.readSaved('timer').catch(() => {});
    await openApp('ann');
    await expectBoth();
  });
});

describe('what older versions saved', () => {
  const fill = async () => {
    await AsyncStorage.multiSet([
      [DECKS, oldDecks],
      [EVENTS, JSON.stringify([{ ...biology, reminderNotificationId: 'r' }])],
      [
        'activeRecallStudyMaterialsCacheV1',
        '{"cells":{"summary":"s","quiz":["q?"],"updatedAt":5}}',
      ],
      [
        'activeRecallWeaknessesCacheV1',
        '{"cells":{"weaknesses":["light"],"updatedAt":5},"atoms":{"weaknesses":["ion"],"updatedAt":6}}',
      ],
      ['pomodoroTotalMinutes', '175'],
      ['launchStreak:ann', '3'],
      ['lastLaunchDate:ann', '2026-12-27'],
      ['appUsageSecondsByDay:ann', '{"2026-12-27":600,"2026-12-01":60}'],
      ['notificationsEnabled', 'false'],
    ]);
  };
  const expectAll = async () => {
    expect(await data.readDecks()).toMatchObject([
      { id: '1750000000000-x', name: 'Biology', cardCount: 1 },
      {
        id: '1750000000001-y',
        name: "O'Neill; DROP TABLE decks",
        cardCount: 0,
      },
    ]);
    expect(await data.readDueCards('1750000000000-x')).toEqual([oldCard]);
    expect(await data.readEvents('2026-12-28')).toEqual([biology]);
    // It has no answers, so nobody can study with it.
    expect(await data.readQuiz('Cells')).toBeNull();
    expect(await data.readWeaknessesHere('cells')).toEqual(['light']);
    expect(await data.readWeaknessesHere('atoms')).toEqual(['ion']);
    expect(await data.readFocusMinutes()).toBe(175);
    expect(await data.readStudied('2026-12-01', '2026-12-31')).toEqual({
      '2026-12-01': inApp(1),
      '2026-12-25': inApp(0),
      '2026-12-26': inApp(0),
      '2026-12-27': inApp(10),
    });
  };

  test('is taken over once, and then removed', async () => {
    await fill();
    await openApp('ann');
    await expectAll();
    expect(await old(DECKS)).toBeNull();
    expect(await old('launchStreak:ann')).toBeNull();
    expect(await old('notificationsEnabled')).toBe('false');
    // Deleting something is not undone by the next start.
    await data.deleteDeck('1750000000000-x');
    await openApp('ann');
    expect(await data.readDecks()).toHaveLength(1);
    // The next person does not get it as well.
    await data.switchTo('bob');
    expect(await data.readDecks()).toEqual([]);
  });

  test.each([
    ['making the tables', /CREATE TABLE/],
    ['saving the decks', /INTO decks/],
    ['saving the days', /INTO days/],
    ['noting that it is done', /REPLACE INTO saved/],
  ])('is not lost or doubled when it fails at %s', async (_, pattern) => {
    await fill();
    phone.failOn(pattern);
    await openApp('ann');
    await expect(data.readDecks()).rejects.toThrow();
    phone.failOn(null);
    await openApp('ann');
    await expectAll();
  });

  test('is not lost when the old storage fails for a moment', async () => {
    await fill();
    await openApp('ann');
    AsyncStorage.getItem.mockRejectedValueOnce(new Error('locked'));
    await expect(data.readDecks()).rejects.toThrow('locked');
    await expectAll();
  });

  test('is not removed when it is too large for Android to read', async () => {
    await fill();
    const getItem = AsyncStorage.getItem.getMockImplementation();
    AsyncStorage.getItem.mockImplementation(async (key) => {
      if (key === DECKS)
        throw new Error('Row too big to fit into CursorWindow');
      return getItem(key);
    });
    await openApp('ann');
    expect(await data.readFocusMinutes()).toBe(175);
    AsyncStorage.getItem.mockImplementation(getItem);
    expect(await old(DECKS)).toBe(oldDecks);
    expect(await old(EVENTS)).toBeNull();
  });

  test('is kept as it is when it is damaged', async () => {
    await fill();
    await AsyncStorage.setItem(DECKS, oldDecks.slice(0, 100));
    await openApp('ann');
    expect(await data.readDecks()).toEqual([]);
    expect(await data.readSaved(`unreadable:${DECKS}`)).toBe(
      oldDecks.slice(0, 100),
    );
    expect(await data.readFocusMinutes()).toBe(175);
  });

  test('goes to its owner when two people used the version before', async () => {
    await fill();
    await AsyncStorage.multiSet([
      ['accountData.owner', 'ann'],
      [
        `accountData.saved:bob:${DECKS}`,
        '[{"id":"b","name":"Law","cards":[]}]',
      ],
      ['accountData.saved:bob:pomodoroTotalMinutes', '10'],
    ]);
    await openApp('bob');
    expect(await data.readDecks()).toMatchObject([{ name: 'Law' }]);
    expect(await data.readFocusMinutes()).toBe(10);
    expect(await old(DECKS)).toBe(oldDecks);
    await openApp('ann');
    await expectAll();
  });

  test('is complete with thousands of cards', async () => {
    const cards = Array.from({ length: 5000 }, (_, i) => ({
      ...oldCard,
      id: `c${i}`,
      question: `ما هي ${i}? 日本 "'`,
      due: '2025-01-01T00:00:00.000Z',
    }));
    await AsyncStorage.setItem(
      DECKS,
      JSON.stringify([{ id: 'd', name: 'Big', cards }]),
    );
    await openApp('ann');
    const due = await data.readDueCards('d');
    expect(due).toHaveLength(5000);
    expect(due[4999].question).toBe(`ما هي 4999? 日本 "'`);
    expect(due[0].due).toBe(Date.UTC(2025, 0, 1));
  });
});

describe('deleting an account', () => {
  test('leaves nothing, and late work does not bring it back', async () => {
    await AsyncStorage.multiSet([
      ['accountData.owner', 'ann'],
      [DECKS, oldDecks],
    ]);
    await openApp('bob');
    await data.addDeck('Law');
    await openApp('ann');
    // Never opened, so the old data was not taken over either.
    await data.deletePerson('ann');
    expect(await old(DECKS)).toBeNull();
    expect([...phone.files.keys()]).toEqual(['person-bob.db']);
    await expect(data.noteToday('ann')).rejects.toThrow('deleted');
    await expect(data.readDecks()).rejects.toThrow('Nobody');
    expect([...phone.files.keys()]).toEqual(['person-bob.db']);
    await data.switchTo('bob');
    expect(await data.readDecks()).toMatchObject([{ name: 'Law' }]);
  });
});

describe('topics', () => {
  beforeEach(() => openApp('ann'));

  const question = (name) => ({
    question: `${name}?`,
    answer: `${name}!`,
    points: ['p'],
    concept: name,
  });

  test('keep the quiz and what was hard apart', async () => {
    await data.saveQuiz(' Cells', { summary: 's', questions: [question('q')] });
    await data.saveWeaknessesHere('cells', ['light']);
    await data.saveQuiz('CELLS ', { summary: 't', questions: [question('r')] });
    expect(await data.readQuiz('cells')).toEqual({
      summary: 't',
      questions: [question('r')],
    });
    expect(await data.readWeaknessesHere('Cells')).toEqual(['light']);
    expect(await data.readQuiz('constructor')).toBeNull();
    expect(await data.readWeaknessesHere('constructor')).toEqual([]);
  });

  test('forget the oldest quizzes, but never what was hard', async () => {
    await data.saveWeaknessesHere('t0', ['light']);
    for (let i = 0; i <= 200; i += 1)
      await data.saveQuiz(`t${i}`, {
        summary: 's',
        questions: [question('q')],
      });
    expect(await data.readQuiz('t0')).toBeNull();
    expect(await data.readQuiz('t1')).not.toBeNull();
    expect(await data.readWeaknessesHere('t0')).toEqual(['light']);
  });
});

describe('days', () => {
  const at = (...date) => new Date(...date).getTime();
  const noteOn = async (...date) => {
    jest.useFakeTimers({
      doNotFake: ['nextTick', 'setImmediate', 'queueMicrotask'],
    });
    jest.setSystemTime(at(...date));
    await data.noteToday('ann');
  };
  beforeEach(() => openApp('ann'));
  afterEach(() => jest.useRealTimers());

  test('in a row are counted across a change of the clocks', async () => {
    // The clocks change on 8 March in America and on 29 March in Europe.
    for (let day = 5; day <= 31; day += 1) await noteOn(2026, 2, day, 23, 30);
    expect(await data.readStreak()).toBe(27);
  });

  test('may miss today, but not yesterday', async () => {
    await noteOn(2026, 11, 26, 9);
    await noteOn(2026, 11, 27, 9);
    jest.setSystemTime(at(2026, 11, 28, 9));
    expect(await data.readStreak()).toBe(2);
    jest.setSystemTime(at(2026, 11, 29, 9));
    expect(await data.readStreak()).toBe(0);
  });

  test('share the time of an evening that goes past midnight', async () => {
    await data.addTimeInApp(
      'ann',
      at(2026, 11, 31, 23, 50),
      at(2027, 0, 1, 0, 5),
    );
    await data.addTimeInApp('ann', at(2027, 0, 1, 8), at(2027, 0, 1, 8, 1));
    expect(await data.readStudied('2026-12-31', '2027-01-01')).toEqual({
      '2026-12-31': inApp(10),
      '2027-01-01': inApp(6),
    });
    // Only the days that were asked for.
    expect(await data.readStudied('2027-01-01', '2027-01-31')).toEqual({
      '2027-01-01': inApp(6),
    });
  });

  test('has the focus sessions on the day on which they ended', async () => {
    await data.saveTimer(null, [
      { id: 'a', endedAt: at(2026, 11, 31, 23, 59), minutes: 25 },
      { id: 'b', endedAt: at(2027, 0, 1, 0, 0), minutes: 25 },
      { id: 'c', endedAt: at(2027, 0, 1, 9), minutes: 50 },
    ]);
    expect(await data.readStudied('2027-01-01', '2027-01-01')).toEqual({
      '2027-01-01': { sessions: 2, focusMinutes: 75, minutesInApp: 0 },
    });
  });
});

test('no screen or feature uses the old storage for study data', () => {
  const allowed = [
    'components/ThemeContext.tsx',
    'components/settings.ts',
    'components/session/savedLaunch.ts',
    'components/session/session.ts',
    'components/data/database.ts',
    'components/data/oldData.ts',
    // The addresses that were invited, kept for each account.
    'components/together/recentInvites.ts',
  ];
  const using = ['app', 'components']
    .flatMap((folder) =>
      fs
        .readdirSync(folder, { recursive: true })
        .map((file) => `${folder}/${String(file).replace(/\\/g, '/')}`),
    )
    .filter((file) => /\.tsx?$/.test(file))
    .filter((file) => fs.readFileSync(file, 'utf8').includes('AsyncStorage'));
  expect(using.filter((file) => !allowed.includes(file))).toEqual([]);
});
