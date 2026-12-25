import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { OUTSIDE_URL } from './outside.mjs';
import { PROJECT } from './people.mjs';

process.env.GCLOUD_PROJECT = PROJECT;
process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';
process.env.FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099';
process.env.FIREBASE_STORAGE_EMULATOR_HOST = '127.0.0.1:9199';

// The server's own copy of the Admin SDK, so that both are the same version.
const functions = resolve(import.meta.dirname, '../../functions/package.json');
export const fromFunctions = createRequire(functions);
const { initializeApp } = fromFunctions('firebase-admin/app');
const { getAuth } = fromFunctions('firebase-admin/auth');
const { getFirestore, Timestamp } = fromFunctions('firebase-admin/firestore');
const { getStorage } = fromFunctions('firebase-admin/storage');

// Without options, so that a test can also load the functions themselves.
initializeApp();
export const auth = getAuth();
export const db = getFirestore();
export const bucket = getStorage().bucket(`${PROJECT}.appspot.com`);
export { Timestamp };

const PASSWORD = 'Study-hard-9';
const accounts = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';

async function post(url, body, headers = {}) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });
  return { status: response.status, body: await response.json() };
}

/** Makes an account and signs it in, like the app does. */
export async function person(name, { isConfirmed = true } = {}) {
  const email = `${name}@example.test`;
  const { uid } = await auth.createUser({
    email,
    password: PASSWORD,
    emailVerified: isConfirmed,
  });
  const { body } = await post(
    `${accounts}/accounts:signInWithPassword?key=demo-key`,
    { email, password: PASSWORD, returnSecureToken: true },
  );
  return { uid, email, token: body.idToken };
}

/** Calls a function like the app does. Returns its result, or its error. */
export async function call(name, who, data) {
  const { body } = await post(
    `http://127.0.0.1:5001/${PROJECT}/us-central1/${name}`,
    { data },
    who ? { authorization: `Bearer ${who.token}` } : {},
  );
  return body.error ? { error: body.error } : { result: body.result };
}

/** What Gemini and the push service were asked. */
export const seenOutside = async () =>
  (await fetch(`${OUTSIDE_URL}/seen`)).json();
/** Forgets that, and sets what they answer next. */
export const nextOutside = (next = {}) => post(`${OUTSIDE_URL}/next`, next);

export async function startOver() {
  await fetch(
    `http://127.0.0.1:8080/emulator/v1/projects/${PROJECT}/databases/(default)/documents`,
    { method: 'DELETE' },
  );
  await fetch(
    `http://127.0.0.1:9099/emulator/v1/projects/${PROJECT}/accounts`,
    {
      method: 'DELETE',
      headers: { authorization: 'Bearer owner' },
    },
  );
  await nextOutside();
}

/** Waits for something that happens a moment later. */
export async function until(check, seconds = 10) {
  const end = Date.now() + seconds * 1000;
  for (;;) {
    const value = await check();
    if (value) return value;
    if (Date.now() > end) throw new Error('It did not happen in time');
    await new Promise((done) => setTimeout(done, 150));
  }
}
/** Limits start again with every minute, so a test must not run across one. */
export async function untilMinuteHasRoom(seconds = 5) {
  const left = 60_000 - (Date.now() % 60_000);
  if (left < seconds * 1000) await pause(left + 50);
}
export const pause = (ms) => new Promise((done) => setTimeout(done, ms));
