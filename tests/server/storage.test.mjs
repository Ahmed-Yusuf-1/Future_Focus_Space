import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import { assertFails, assertSucceeds } from '@firebase/rules-unit-testing';
import {
  deleteObject,
  getDownloadURL,
  listAll,
  ref,
  uploadBytes,
} from 'firebase/storage';
import { ADA, as, BEN, openRules } from './people.mjs';

let env;
before(async () => {
  env = await openRules();
});
after(() => env.cleanup());
beforeEach(() => env.clearStorage());

const JPEG = { contentType: 'image/jpeg' };
const picture = new Uint8Array([0xff, 0xd8, 0xff, 0xe0]);
const at = (person, path) => ref(as(env, person).storage(), path);

test('people upload their own picture and get its link', async () => {
  const mine = at(ADA, 'profilePictures/ada/1.jpg');
  await assertSucceeds(uploadBytes(mine, picture, JPEG));
  await assertSucceeds(getDownloadURL(mine));
});

test('people delete the picture they replace', async () => {
  const mine = at(ADA, 'profilePictures/ada/1.jpg');
  await assertSucceeds(uploadBytes(mine, picture, JPEG));
  await assertSucceeds(deleteObject(mine));
  await assert.rejects(getDownloadURL(mine), {
    code: 'storage/object-not-found',
  });
});

test('nobody touches the pictures of somebody else', async () => {
  await assertSucceeds(
    uploadBytes(at(ADA, 'profilePictures/ada/1.jpg'), picture, JPEG),
  );
  const theirs = at(BEN, 'profilePictures/ada/1.jpg');
  await assertFails(getDownloadURL(theirs));
  await assertFails(uploadBytes(theirs, picture, JPEG));
  await assertFails(deleteObject(theirs));
  await assertFails(listAll(at(BEN, 'profilePictures/ada')));
  const visitor = env.unauthenticatedContext().storage();
  await assertFails(
    uploadBytes(ref(visitor, 'profilePictures/ada/2.jpg'), picture, JPEG),
  );
});

test('only pictures of a sensible size are accepted', async () => {
  const mine = (name) => at(ADA, `profilePictures/ada/${name}`);
  const html = { contentType: 'text/html' };
  await assertFails(uploadBytes(mine('1.html'), picture, html));
  const svg = { contentType: 'image/svg+xml' };
  await assertFails(uploadBytes(mine('1.svg'), picture, svg));
  const huge = new Uint8Array(10 * 1024 * 1024 + 1);
  await assertFails(uploadBytes(mine('1.jpg'), huge, JPEG));
});

test('there is no other place for files', async () => {
  for (const path of ['anything.jpg', 'profilePictures/1.jpg', 'ada/1.jpg'])
    await assertFails(uploadBytes(at(ADA, path), picture, JPEG));
});
