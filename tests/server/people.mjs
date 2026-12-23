import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { initializeTestEnvironment } from '@firebase/rules-unit-testing';

export const PROJECT = 'demo-focus-space';
const root = resolve(import.meta.dirname, '..', '..');

/** The people in these tests. Their addresses are confirmed unless it says so. */
export const ADA = { uid: 'ada', email: 'ada@example.test' };
export const BEN = { uid: 'ben', email: 'ben@example.test' };
export const EVE = { uid: 'eve', email: 'eve@example.test' };

export function openRules() {
  const read = (name) => readFileSync(join(root, name), 'utf8');
  return initializeTestEnvironment({
    projectId: PROJECT,
    firestore: {
      host: '127.0.0.1',
      port: 8080,
      rules: read('firestore.rules'),
    },
    storage: { host: '127.0.0.1', port: 9199, rules: read('storage.rules') },
  });
}

/** What the database sees when this person's app calls it. */
export const as = (env, person, { isConfirmed = true } = {}) =>
  env.authenticatedContext(person.uid, {
    email: person.email,
    email_verified: isConfirmed,
  });
