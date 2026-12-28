import {
  reauthenticateWithCredential,
  updatePassword,
  updateProfile,
} from 'firebase/auth';
import { setDoc } from 'firebase/firestore';
import { getDownloadURL, uploadBytes } from 'firebase/storage';
import { auth } from '@/firebase/firebaseConfig';
import { changeName, changePassword, changePicture } from '../profile/account';
import { deleteReplacedPicture } from '../profilePicture';
import { refreshUser } from '../session/session';

jest.mock('@/firebase/firebaseConfig', () => ({
  auth: { currentUser: null },
  db: {},
  storage: { name: 'new' },
  storageAppspotFallback: { name: 'old' },
}));
jest.mock('firebase/auth', () => ({
  EmailAuthProvider: { credential: (...parts) => parts },
  reauthenticateWithCredential: jest.fn(async () => {}),
  updatePassword: jest.fn(async () => {}),
  updateProfile: jest.fn(async () => {}),
}));
jest.mock('firebase/firestore', () => ({
  doc: (_db, ...path) => path.join('/'),
  serverTimestamp: () => 'now',
  setDoc: jest.fn(async () => {}),
}));
jest.mock('firebase/storage', () => ({
  ref: ({ name }, path) => `${name}:${path}`,
  uploadBytes: jest.fn(async () => {}),
  getDownloadURL: jest.fn(async (at) => `https://${at}`),
}));
jest.mock('../profilePicture', () => ({ deleteReplacedPicture: jest.fn() }));
jest.mock('../session/session', () => ({ refreshUser: jest.fn() }));

const problem = (code) => Object.assign(new Error(code), { code });
const FILE = { uri: 'file:///picture', type: 'image/jpeg' };

beforeEach(() => {
  jest.clearAllMocks();
  auth.currentUser = { uid: 'sam', email: 'sam@x.org', photoURL: 'before' };
  global.XMLHttpRequest = class {
    open() {}
    send() {
      this.response = { type: 'image/jpeg' };
      this.onload();
    }
  };
});

test('a name with accents is saved, for the account and for others', async () => {
  expect(await changeName('  José   Núñez ')).toBeNull();
  const saved = { displayName: 'José Núñez' };
  expect(updateProfile).toHaveBeenCalledWith(auth.currentUser, saved);
  expect(setDoc.mock.calls[0][1]).toMatchObject(saved);
  expect(refreshUser).toHaveBeenCalled();
});

test('a failure says so and changes nothing else', async () => {
  updateProfile.mockRejectedValueOnce(problem('auth/network-request-failed'));
  expect(await changeName('Sam')).toMatch(/No connection/);
  expect(setDoc).not.toHaveBeenCalled();
  auth.currentUser = null;
  expect(await changeName('Sam')).toMatch(/still connecting/);
});

test('a picture is uploaded, used, and the one before is deleted', async () => {
  expect(await changePicture(FILE)).toBeNull();
  const [target, , { contentType }] = uploadBytes.mock.calls[0];
  expect(target).toMatch(/^new:profilePictures\/sam\/\d+\.jpg$/);
  expect(contentType).toBe('image/jpeg');
  expect(updateProfile.mock.calls[0][1]).toEqual({
    photoURL: await getDownloadURL.mock.results[0].value,
  });
  expect(deleteReplacedPicture).toHaveBeenCalledWith('sam', 'before');
});

test('a picture can be removed, and stays when that fails', async () => {
  expect(await changePicture(null)).toBeNull();
  expect(updateProfile.mock.calls[0][1]).toEqual({ photoURL: '' });
  expect(setDoc.mock.calls[0][1]).toMatchObject({ photoURL: null });

  deleteReplacedPicture.mockClear();
  uploadBytes.mockRejectedValueOnce(problem('storage/unauthorized'));
  expect(await changePicture(FILE)).toMatch(/too large/);
  expect(deleteReplacedPicture).not.toHaveBeenCalled();
});

test('the wrong password is told at the field it is about', async () => {
  reauthenticateWithCredential.mockRejectedValueOnce(
    problem('auth/invalid-credential'),
  );
  expect(await changePassword('wrong', 'Right-1-now')).toEqual({
    field: 'current',
    text: 'This is not your current password.',
  });
  expect(updatePassword).not.toHaveBeenCalled();
  expect(await changePassword('right', 'Right-1-now')).toBeNull();
});
