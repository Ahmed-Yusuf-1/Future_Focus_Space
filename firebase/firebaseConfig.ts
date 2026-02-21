import {initializeApp } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth';
import {getFirestore} from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { initializeAuth } = FirebaseAuth;
const getReactNativePersistence = (
  FirebaseAuth as unknown as {
    getReactNativePersistence?: (storage: typeof AsyncStorage) => any;
  }
).getReactNativePersistence;

/**
 * Firebase client configuration loaded from Expo public environment variables.
 *
 * These values are safe for client use and identify this app's Firebase project.
 */
const firebaseConfig = {
    apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID
};

const configuredStorageBucket = (process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || '').replace(/^gs:\/\//, '').trim();
const projectId = process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || '';
const primaryStorageBucket = configuredStorageBucket || (projectId ? `${projectId}.appspot.com` : '');
const primaryStorageBucketUrl = primaryStorageBucket ? `gs://${primaryStorageBucket}` : '';

const legacyAppspotBucket =
  configuredStorageBucket.endsWith('.firebasestorage.app') && projectId
    ? `${projectId}.appspot.com`
    : '';
const legacyAppspotBucketUrl = legacyAppspotBucket ? `gs://${legacyAppspotBucket}` : '';

/**
 * Shared Firebase app instance for the React Native client.
 */
const app = initializeApp(firebaseConfig);

/**
 * Firebase Auth instance configured with AsyncStorage persistence
 * so users stay signed in between app launches.
 */
export const auth = initializeAuth(app, {
  ...(getReactNativePersistence
    ? { persistence: getReactNativePersistence(AsyncStorage) }
    : {}),
});

/**
 * Firestore database instance for client-side reads/writes.
 */
export const db = getFirestore(app);

/**
 * Firebase Storage instance for media uploads (e.g., profile images).
 */
export const storage = primaryStorageBucketUrl ? getStorage(app, primaryStorageBucketUrl) : getStorage(app);

export const storageAppspotFallback =
  legacyAppspotBucketUrl && legacyAppspotBucketUrl !== primaryStorageBucketUrl
    ? getStorage(app, legacyAppspotBucketUrl)
    : null;