import { emailCodeIn } from '../auth/emailLink';
import { NO_CONNECTION, problemFor, UNKNOWN } from '../auth/authMessages';
import {
  checkEmail,
  checkName,
  checkNewPassword,
  passwordRules,
} from '../auth/fields';
import { passwordregex } from '../regex';

jest.mock('@/firebase/firebaseConfig', () => ({ auth: { currentUser: null } }));
jest.mock('@/components/session/session', () => ({ refreshUser: jest.fn() }));
jest.mock('firebase/auth', () => ({ applyActionCode: jest.fn() }));

describe('checks before asking the server', () => {
  it.each([
    'Ann',
    'Zoë van der Berg',
    "O'Neill",
    'O’Neill',
    'Jean-Luc',
    'محمد',
    'J. R. Smith',
  ])('accepts the name %s', (name) => expect(checkName(name)).toBeNull());
  it.each(['', '   ', 'a'.repeat(51), 'Ann <b>', 'x@y'])(
    'refuses the name "%s"',
    (name) => expect(checkName(name)).toEqual(expect.any(String)),
  );

  it('accepts an address with spaces around it, as keyboards add them', () => {
    expect(checkEmail(' Sam@Example.com ')).toBeNull();
    expect(checkEmail('sam@example')).toEqual(expect.any(String));
    expect(checkEmail('')).toEqual(expect.any(String));
  });

  // The list on screen and the rule behind it must never disagree.
  it.each([
    'Study-hard-9',
    'aA1!aaaa',
    'aA1!aaa',
    'study-hard-9',
    'STUDY-HARD-9',
    'Studyhard9',
    'Study-hard',
    '',
    'Aa1 aaaaa',
  ])('the visible rules agree with the real one for "%s"', (password) => {
    const allMet = passwordRules(password).every(({ isMet }) => isMet);
    expect(allMet).toBe(passwordregex.test(password));
    expect(checkNewPassword(password) === null).toBe(allMet);
  });
});

describe('what people are told', () => {
  it('never says whether an address has an account when signing in', () => {
    const texts = [
      'auth/user-not-found',
      'auth/wrong-password',
      'auth/invalid-credential',
    ].map((code) => problemFor({ code }).text);
    expect(new Set(texts).size).toBe(1);
  });

  it('puts the message at the field it is about', () => {
    expect(problemFor({ code: 'auth/email-already-in-use' }).field).toBe(
      'email',
    );
    expect(problemFor({ code: 'auth/requires-recent-login' }).field).toBe(
      'password',
    );
    expect(problemFor({ code: 'auth/network-request-failed' })).toEqual({
      field: 'form',
      text: NO_CONNECTION,
    });
  });

  it('has something calm to say about everything else', () => {
    for (const error of [
      null,
      undefined,
      'x',
      {},
      { code: 12500 },
      new Error('auth/internal'),
    ]) {
      expect(problemFor(error)).toEqual({ field: 'form', text: UNKNOWN });
    }
  });
});

describe('email links', () => {
  it('finds the code in a confirmation link', () => {
    expect(
      emailCodeIn(
        'https://x.test/__/auth/action?mode=verifyEmail&oobCode=a%2Db&lang=en',
      ),
    ).toBe('a-b');
    expect(
      emailCodeIn('focus-space://x?mode=verifyAndChangeEmail&oobCode=abc#top'),
    ).toBe('abc');
  });

  it.each([
    'focus-space://pomodoro?invite=1',
    'focus-space://',
    'https://x.test/?mode=verifyEmail',
    'https://x.test/?mode=resetPassword&oobCode=abc',
    'https://x.test/?mode=verifyEmail&oobCode=%E0%A4%A',
  ])('leaves %s alone', (url) => expect(emailCodeIn(url)).toBeNull());
});
