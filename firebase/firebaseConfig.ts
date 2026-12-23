import { initializeApp } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth';
import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';
import { connectFunctionsEmulator, getFunctions } from 'firebase/functions';
import { connectStorageEmulator, getStorage } from 'firebase/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { startAppCheck } from './appCheck';

const { connectAuthEmulator, initializeAuth } = FirebaseAuth;
// Only exists in the React Native build of Firebase, which the types leave out.
const { getReactNativePersistence } = FirebaseAuth as unknown as {
  getReactNativePersistence?: (
    storage: typeof AsyncStorage,
  ) => FirebaseAuth.Persistence;
};

/** These values only say which project this is. They are safe inside the app. */
const liveConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
};

/**
 * Local test builds talk to the Firebase emulators on this host instead of the
 * live project. `scripts/test-apk.mjs` sets it, and the review gate refuses it
 * in any env file, so a store build can never contain it. The "demo-" project
 * id makes Firebase refuse to reach real services even by mistake.
 */
const emulatorHost = process.env.EXPO_PUBLIC_FIREBASE_EMULATOR_HOST;
const firebaseConfig = emulatorHost
  ? {
      ...liveConfig,
      apiKey: 'demo-key',
      projectId: 'demo-focus-space',
      storageBucket: 'demo-focus-space.appspot.com',
    }
  : liveConfig;

/** Needed to find the user that Firebase saves on the phone between launches. */
export const authApiKey = firebaseConfig.apiKey ?? '';

const app = initializeApp(firebaseConfig);
// The emulators take calls without proof, and no store vouches for these builds.
if (!emulatorHost) startAppCheck(app);

/** Keeps people signed in between launches. */
export const auth = initializeAuth(app, {
  ...(getReactNativePersistence
    ? { persistence: getReactNativePersistence(AsyncStorage) }
    : {}),
});
export const db = getFirestore(app);
export const functions = getFunctions(app);
export const storage = getStorage(app);

/** The name that older projects gave the same place for files. */
const bucket = firebaseConfig.storageBucket ?? '';
export const storageAppspotFallback = bucket.endsWith('.firebasestorage.app')
  ? getStorage(app, `gs://${firebaseConfig.projectId}.appspot.com`)
  : null;

if (emulatorHost) {
  connectAuthEmulator(auth, `http://${emulatorHost}:9099`, {
    disableWarnings: true,
  });
  connectFirestoreEmulator(db, emulatorHost, 8080);
  connectFunctionsEmulator(functions, emulatorHost, 5001);
  connectStorageEmulator(storage, emulatorHost, 9199);
}
