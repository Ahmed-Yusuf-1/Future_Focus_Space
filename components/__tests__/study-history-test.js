import AsyncStorage from '@react-native-async-storage/async-storage';
import { phone } from 'expo-sqlite';
import { addDoc, getDocs, updateDoc } from 'firebase/firestore';
import { switchTo } from '../data/database';
import { saveWeaknessesHere } from '../data/topics';
import { getSession } from '../session/session';
import { loadWeaknesses, saveWeaknesses } from '../studyHistory';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock('@/firebase/firebaseConfig', () => ({ db: {} }));
jest.mock('../session/session', () => ({ getSession: jest.fn() }));
jest.mock('firebase/firestore', () => ({
  addDoc: jest.fn(),
  collection: jest.fn(),
  getDocs: jest.fn(),
  query: jest.fn(),
  updateDoc: jest.fn(),
  where: jest.fn((field, _, value) => ({ field, value })),
  Timestamp: { now: () => 'now' },
}));

const found = (...lists) => {
  const docs = lists.map((weaknesses, i) => ({
    ref: `entry ${i}`,
    get: () => weaknesses,
  }));
  return { docs, empty: docs.length === 0 };
};

beforeEach(async () => {
  jest.clearAllMocks();
  await AsyncStorage.clear();
  await switchTo('ada');
  await saveWeaknessesHere('cells', []);
  getSession.mockReturnValue({ user: { uid: 'ada' } });
  jest.spyOn(console, 'warn').mockImplementation(() => {});
});

it('saves a new topic once, and changes it after that', async () => {
  getDocs.mockResolvedValueOnce(found());
  await saveWeaknesses(' Cells ', ['stroma', 'stroma', 'light']);
  expect(addDoc).toHaveBeenCalledWith(undefined, {
    userId: 'ada',
    topic: 'cells',
    weaknesses: ['stroma', 'light'],
    timestamp: 'now',
  });

  getDocs.mockResolvedValueOnce(found(['stroma']));
  await saveWeaknesses('cells', []);
  expect(addDoc).toHaveBeenCalledTimes(1);
  expect(updateDoc).toHaveBeenCalledWith('entry 0', {
    weaknesses: [],
    timestamp: 'now',
  });
});

it('brings back what was hard, from the account first', async () => {
  getDocs.mockResolvedValueOnce(found());
  await saveWeaknesses('cells', ['light']);
  getDocs.mockResolvedValueOnce(found(['stroma'], ['stroma', 'sugar', 7]));
  expect(await loadWeaknesses('CELLS')).toEqual(['stroma', 'sugar']);
  // Got better at everything.
  getDocs.mockResolvedValueOnce(found([]));
  expect(await loadWeaknesses('cells')).toEqual([]);
});

it('uses the phone without a connection, an account or a permission', async () => {
  getDocs.mockResolvedValueOnce(found());
  await saveWeaknesses('cells', ['light']);
  getDocs.mockResolvedValueOnce(found());
  expect(await loadWeaknesses('cells')).toEqual(['light']);
  getDocs.mockRejectedValueOnce(new Error('permission-denied'));
  expect(await loadWeaknesses('cells')).toEqual(['light']);
  getSession.mockReturnValue({ user: null });
  expect(await loadWeaknesses('cells')).toEqual(['light']);
  expect(await loadWeaknesses('other')).toEqual([]);
});

it('never fails in front of the person', async () => {
  getDocs.mockRejectedValueOnce(new Error('permission-denied'));
  await expect(saveWeaknesses('cells', ['light'])).resolves.toBeUndefined();
  phone.failOn(/topics/);
  getDocs.mockResolvedValueOnce(found()).mockResolvedValueOnce(found());
  await expect(loadWeaknesses('cells')).resolves.toEqual([]);
  // The account still gets it when the phone is full.
  await saveWeaknesses('cells', ['light']);
  expect(addDoc).toHaveBeenCalledTimes(1);
  phone.failOn(null);
});
