import { emailregex, passwordregex } from '../regex';

/** Checks for the sign-in and sign-up forms. Each returns a problem or null. */

const NAME = /^[\p{L}\p{M}\s.'’-]{1,50}$/u;

export const cleanEmail = (email: string) => email.trim().toLowerCase();

/** The name as it is stored, with single spaces. */
export const cleanName = (name: string) => name.trim().replace(/\s+/g, ' ');

export function checkName(name: string): string | null {
  const clean = cleanName(name);
  if (!clean) return 'Enter the name you would like us to use.';
  if (clean.length > 50) return 'Use at most 50 letters.';
  if (!NAME.test(clean))
    return 'Use only letters, spaces, hyphens and apostrophes.';
  return null;
}

export function checkEmail(email: string): string | null {
  const clean = cleanEmail(email);
  if (!clean) return 'Enter your email address.';
  if (!emailregex.test(clean))
    return 'Check this address. It should look like name@example.com.';
  return null;
}

export type PasswordRule = { label: string; isMet: boolean };

/** What a new password needs, in the order it is shown. */
export function passwordRules(password: string): PasswordRule[] {
  return [
    {
      label: 'At least 8 characters',
      isMet: password.length >= 8 && password.length <= 128,
    },
    {
      label: 'A capital and a small letter',
      isMet: /[A-Z]/.test(password) && /[a-z]/.test(password),
    },
    { label: 'A number', isMet: /[0-9]/.test(password) },
    {
      label: 'A symbol, such as ! or ?',
      isMet: /[!@#$%^&*()+_\-=[\]{};':"\\|,.<>/?]/.test(password),
    },
  ];
}

export function checkNewPassword(password: string): string | null {
  if (!password) return 'Choose a password.';
  if (password.length > 128) return 'Use at most 128 characters.';
  return passwordregex.test(password)
    ? null
    : 'This password is missing something from the list.';
}
