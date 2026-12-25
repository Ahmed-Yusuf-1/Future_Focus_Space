import { validUntil } from '@/firebase/appCheck';
import { isOpen } from '../invitations';
import { explainServerProblem } from '../server/serverProblem';

jest.mock('@/firebase/firebaseConfig', () => ({ db: {}, functions: {} }));
jest.mock('@react-native-firebase/app-check', () => ({}));
jest.mock('firebase/app-check', () => ({}));

describe('explaining a problem with the server', () => {
  const otherwise = 'It did not work.';
  const text = (code, more = {}) =>
    explainServerProblem({ code, message: '', ...more }, otherwise);

  it('says when there is no connection, however Firebase reports it', () => {
    const offline = 'No connection. Check your internet and try again.';
    expect(text('unavailable')).toBe(offline);
    expect(text('functions/unavailable')).toBe(offline);
    // What a call without a network really throws.
    expect(text('functions/internal', { message: 'internal [0]' })).toBe(
      offline,
    );
  });

  it('can say something else for no connection, but only for that', () => {
    const say = (code) =>
      explainServerProblem({ code }, otherwise, 'The timer goes on.');
    expect(say('unavailable')).toBe('The timer goes on.');
    expect(say('permission-denied')).toBe(otherwise);
  });

  it('keeps to the general words when the server failed', () => {
    const failed = { message: 'The AI did not answer. [500]' };
    expect(text('functions/internal', failed)).toBe(otherwise);
    expect(text('permission-denied')).toBe(otherwise);
    for (const odd of [null, undefined, 'text', {}, new Error('x')])
      expect(explainServerProblem(odd, otherwise)).toBe(otherwise);
  });

  it('tells limits apart', () => {
    const full = (reason) =>
      text('functions/resource-exhausted', { details: { reason } });
    expect(full('minute')).toMatch(/in a minute/);
    expect(full('hour')).toMatch(/in an hour/);
    expect(full('day')).toMatch(/You have reached .* tomorrow/);
    expect(full('everyone')).toMatch(/The AI has reached .* tomorrow/);
    // Too many people at once, which the server itself does not notice.
    expect(full(undefined)).toMatch(/A lot of people/);
  });

  it('says when the AI refused, or the account is not ready', () => {
    const refused = { details: { reason: 'refused' } };
    expect(text('functions/invalid-argument', refused)).toMatch(/other words/);
    expect(text('functions/failed-precondition')).toMatch(/Confirm your email/);
    expect(text('functions/unauthenticated')).toMatch(/sign out and in again/);
  });
});

describe('an invitation', () => {
  const now = 1_800_000_000_000;
  const hour = 3_600_000;
  const at = (ms) => ({ toMillis: () => ms });
  const pending = { status: 'pending', createdAt: now - hour };

  it('is open until its end', () => {
    expect(isOpen({ ...pending, expiresAt: at(now + 1) }, now)).toBe(true);
    expect(isOpen({ ...pending, expiresAt: at(now) }, now)).toBe(false);
  });

  it('without an end lasts a day', () => {
    expect(isOpen(pending, now)).toBe(true);
    expect(isOpen({ ...pending, createdAt: now - 25 * hour }, now)).toBe(false);
  });

  it('is not open once it was answered', () => {
    for (const status of ['accepted', 'rejected', 'started', 'left'])
      expect(isOpen({ ...pending, status }, now)).toBe(false);
  });
});

describe('the proof that a call comes from the app', () => {
  const now = 1_800_000_000_000;
  const token = (payload) => {
    const text = unescape(encodeURIComponent(JSON.stringify(payload)));
    return `a.${btoa(text).replace(/\+/g, '-').replace(/\//g, '_')}.c`;
  };

  it('is used until a minute before its own end', () => {
    const end = now / 1000 + 3600;
    expect(validUntil(token({ exp: end }), now)).toBe(end * 1000 - 60_000);
    // Text that base64 writes differently in a token.
    expect(validUntil(token({ exp: end, sub: '??>>ÿÿ~~' }), now)).toBe(
      end * 1000 - 60_000,
    );
  });

  it('is asked for again soon when the end cannot be read', () => {
    for (const odd of ['', 'x', 'a.b.c', token({}), token({ exp: 'soon' })])
      expect(validUntil(odd, now)).toBe(now + 300_000);
  });
});
