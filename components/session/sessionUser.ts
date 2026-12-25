import type { User } from 'firebase/auth';

/**
 * What the app needs to know about the signed-in person.
 *
 * A plain copy, so that it can come either from Firebase or from what Firebase
 * saved on the phone last time. Screens use it to show a name straight away;
 * anything that changes the account still goes through `auth.currentUser`.
 */
export type SessionUser = {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  emailVerified: boolean;
  /** Firebase provider ids, such as "password" or "google.com". */
  providers: string[];
  createdAt: number | null;
  lastSignInAt: number | null;
};

const text = (value: unknown) =>
  typeof value === 'string' && value ? value : null;

function time(value: unknown): number | null {
  if (typeof value !== 'string' || !value) return null;
  // Saved users hold milliseconds as text, live users hold a written date.
  const ms = /^\d+$/.test(value) ? Number(value) : Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

function providerIds(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((entry) => (entry as { providerId?: unknown } | null)?.providerId)
    .filter((id): id is string => typeof id === 'string');
}

export function fromFirebaseUser(user: User): SessionUser {
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    photoURL: user.photoURL,
    emailVerified: user.emailVerified,
    providers: providerIds(user.providerData),
    createdAt: time(user.metadata.creationTime),
    lastSignInAt: time(user.metadata.lastSignInTime),
  };
}

/** Reads the user that Firebase keeps in storage between launches. */
export function fromSavedUser(
  saved: string | null | undefined,
): SessionUser | null {
  if (!saved) return null;
  try {
    const user = JSON.parse(saved) as Record<string, unknown> | null;
    const uid = text(user?.uid);
    if (!user || !uid) return null;
    return {
      uid,
      email: text(user.email),
      displayName: text(user.displayName),
      photoURL: text(user.photoURL),
      emailVerified: user.emailVerified === true,
      providers: providerIds(user.providerData),
      createdAt: time(user.createdAt),
      lastSignInAt: time(user.lastLoginAt),
    };
  } catch {
    return null;
  }
}

export function isSameUser(
  a: SessionUser | null,
  b: SessionUser | null,
): boolean {
  if (a === b) return true;
  if (!a || !b) return false;
  return JSON.stringify(a) === JSON.stringify(b);
}
