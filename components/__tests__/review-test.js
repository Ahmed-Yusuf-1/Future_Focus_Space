import { answered, begin, currentOf, skip } from '../cards/review';
import { outcomesOf, Rating, waitOf, whenDue } from '../fsrsService';

// Half past seven in the evening, wherever the test runs.
const EVENING = new Date(2026, 11, 28, 19, 30).getTime();
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const newCard = (id = 'a', due = EVENING - HOUR) => ({
  id,
  question: 'q',
  answer: 'a',
  due,
  stability: 0,
  difficulty: 0,
  elapsed_days: 0,
  scheduled_days: 0,
  reps: 0,
  lapses: 0,
  state: 0,
  learning_steps: 0,
  last_review: null,
  last_rating: null,
});
const rate = (card, grade, now) => outcomesOf(card, now)[grade];
/** A card that was learned this evening and comes back after some days. */
const learned = () => {
  const once = rate(newCard(), Rating.Good, EVENING);
  return rate(once, Rating.Good, EVENING + 10 * MINUTE);
};

describe('when a card comes back', () => {
  test('a new one within minutes, or after days when it is easy', () => {
    const {
      [1]: again,
      [2]: hard,
      [3]: good,
      [4]: easy,
    } = outcomesOf(newCard(), EVENING);
    expect(waitOf(again, EVENING)).toBe('1 min');
    expect(waitOf(hard, EVENING)).toBe('6 min');
    expect(waitOf(good, EVENING)).toBe('10 min');
    expect(easy.scheduled_days).toBeGreaterThan(3);
    expect(waitOf(easy, EVENING)).toBe(`${easy.scheduled_days} days`);
  });

  test('days begin at four in the morning, not at the hour of the review', () => {
    const card = learned();
    const due = new Date(card.due);
    expect([due.getHours(), due.getMinutes()]).toEqual([4, 0]);
    expect(due.getDate()).toBe(
      new Date(2026, 11, 28 + card.scheduled_days).getDate(),
    );
    // Someone who studies at one in the morning is still in the same day.
    const late = new Date(2026, 11, 29, 1).getTime();
    const night = rate(newCard(), Rating.Easy, late);
    expect(new Date(night.due).getDate()).toBe(
      new Date(2026, 11, 28 + night.scheduled_days).getDate(),
    );
  });

  test('an evening and the next morning are two days, everywhere', () => {
    const card = learned();
    const morning = new Date(2026, 11, 29, 8).getTime();
    expect(rate(card, Rating.Good, morning).elapsed_days).toBe(1);
    const sameNight = new Date(2026, 11, 28, 23, 50).getTime();
    expect(rate(card, Rating.Good, sameNight).elapsed_days).toBe(0);
  });

  test('a forgotten one is learned again', () => {
    const card = learned();
    const later = card.due + HOUR;
    const forgotten = rate(card, Rating.Again, later);
    expect(forgotten.lapses).toBe(1);
    expect(waitOf(forgotten, later)).toBe('10 min');
    expect(forgotten.due).toBe(later + 10 * MINUTE);
  });

  test('better answers never bring it back sooner', () => {
    let card = learned();
    for (let round = 0; round < 8; round++) {
      const now = card.due + HOUR;
      const {
        [1]: again,
        [2]: hard,
        [3]: good,
        [4]: easy,
      } = outcomesOf(card, now);
      expect(again.due).toBeLessThan(hard.due);
      expect(hard.due).toBeLessThanOrEqual(good.due);
      expect(good.due).toBeLessThan(easy.due);
      expect(good.due).toBeGreaterThan(now);
      card = good;
    }
    expect(card.scheduled_days).toBeGreaterThan(60);
  });

  test('says so in words', () => {
    expect(whenDue(EVENING, EVENING)).toBe('now');
    expect(whenDue(EVENING + MINUTE, EVENING)).toBe('in 1 minute');
    expect(whenDue(EVENING + 3 * HOUR, EVENING)).toBe('in 3 hours');
    expect(whenDue(EVENING + 12 * HOUR, EVENING)).toBe('tomorrow');
    expect(whenDue(EVENING + 3 * DAY, EVENING)).toBe('in 3 days');
    expect(whenDue(EVENING + 100 * DAY, EVENING)).toBe('in 3 months');
    expect(whenDue(EVENING + 550 * DAY, EVENING)).toBe('in 1.5 years');
  });
});

describe('a sitting', () => {
  const three = () =>
    begin(['a', 'b', 'c'].map((id, i) => newCard(id, EVENING - 9 + i)));
  const id = (sitting, now = EVENING) => currentOf(sitting, now)?.id;
  const reply = (sitting, grade, now = EVENING) =>
    answered(sitting, rate(currentOf(sitting, now), grade, now), now);

  test('ends when every card is away for longer than twenty minutes', () => {
    let sitting = three();
    for (const expected of ['a', 'b', 'c']) {
      expect(id(sitting)).toBe(expected);
      sitting = reply(sitting, Rating.Easy);
    }
    expect(currentOf(sitting, EVENING)).toBeNull();
    expect(sitting.answers).toHaveLength(3);
  });

  test('a learned card is done, also just before the next day begins', () => {
    const night = new Date(2026, 11, 29, 3, 45).getTime();
    const once = rate(newCard(), Rating.Again, night);
    const known = { ...rate(once, Rating.Easy, night), scheduled_days: 1 };
    // As if it was due when the day begins, in fifteen minutes.
    const next = { ...known, due: night + 15 * MINUTE };
    expect(answered(begin([once]), next, night).cards).toEqual([]);
  });

  test('a forgotten card comes back when its minute is over', () => {
    let sitting = reply(three(), Rating.Again);
    expect(id(sitting, EVENING + 30_000)).toBe('b');
    expect(id(sitting, EVENING + 61_000)).toBe('a');
    sitting = reply(sitting, Rating.Good, EVENING + 61_000);
    expect(id(sitting, EVENING + 62_000)).toBe('b');
  });

  test('nobody has to wait for the last ones', () => {
    let sitting = reply(three(), Rating.Again);
    sitting = reply(sitting, Rating.Easy);
    sitting = reply(sitting, Rating.Easy);
    expect(id(sitting, EVENING + 1000)).toBe('a');
    sitting = reply(sitting, Rating.Good, EVENING + 1000);
    sitting = reply(sitting, Rating.Good, EVENING + 2000);
    expect(currentOf(sitting, EVENING + 3000)).toBeNull();
    // Only the first answer says whether it was remembered.
    expect(sitting.answers.map((answer) => answer.isRemembered)).toEqual([
      false,
      true,
      true,
    ]);
  });

  test('skipped cards come at the end, again and again', () => {
    let sitting = skip(three(), 'a');
    expect(id(sitting)).toBe('b');
    sitting = skip(sitting, 'b');
    expect(id(sitting)).toBe('c');
    sitting = reply(sitting, Rating.Easy);
    expect(id(sitting)).toBe('a');
    sitting = skip(sitting, 'a');
    expect(id(sitting)).toBe('b');
    sitting = skip(sitting, 'b');
    expect(id(sitting)).toBe('a');
  });

  test('skipping also works for a card that is being learned', () => {
    let sitting = reply(three(), Rating.Again);
    const later = EVENING + 2 * MINUTE;
    expect(id(sitting, later)).toBe('a');
    sitting = skip(sitting, 'a');
    expect(id(sitting, later)).toBe('b');
  });
});
