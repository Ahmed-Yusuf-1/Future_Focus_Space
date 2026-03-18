import {initializeApp } from 'firebase/app';
import * as FirebaseAuth from 'firebase/auth';
import {getFirestore} from 'firebase/firestore';
import { getStorage } from 'firebase/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Platform } from 'react-native';
import { initializeAppCheck, ReCaptchaV3Provider, CustomProvider } from 'firebase/app-check';
import {
  initializeAppCheck as initializeNativeAppCheck,
  getToken as getNativeAppCheckToken,
} from '@react-native-firebase/app-check';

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

let appCheckInitialized = false;

/**
 * Initializes Firebase App Check when supported in the current runtime.
 *
 * For Expo web, this uses reCAPTCHA v3. Native Play Integrity/App Attest
 * setup is controlled through Firebase Console and build-time native config.
 */
const initAppCheck = async () => {
  if (appCheckInitialized) {
    return;
  }

  if (Platform.OS === 'web') {
    const recaptchaSiteKey = (process.env.EXPO_PUBLIC_FIREBASE_RECAPTCHA_V3_SITE_KEY || '').trim();
    if (!recaptchaSiteKey) {
      console.warn('App Check web provider not initialized: EXPO_PUBLIC_FIREBASE_RECAPTCHA_V3_SITE_KEY is missing.');
      return;
    }

    try {
      initializeAppCheck(app, {
        provider: new ReCaptchaV3Provider(recaptchaSiteKey),
        isTokenAutoRefreshEnabled: true,
      });
      appCheckInitialized = true;
    } catch (error) {
      console.warn('App Check web initialization failed:', error);
    }
    return;
  }

  // Native runtime (Android/iOS): use RNFirebase App Check provider and bridge
  // tokens into Firebase JS SDK via a custom provider.
  try {
    const nativeAppCheck = await initializeNativeAppCheck(undefined, {
      provider: {
        providerOptions: {
          android: {
            provider: __DEV__ ? 'debug' : 'playIntegrity',
            debugToken: process.env.EXPO_PUBLIC_APP_CHECK_DEBUG_TOKEN_ANDROID,
          },
          isTokenAutoRefreshEnabled: true,
        },
      },
      isTokenAutoRefreshEnabled: true,
    });

    initializeAppCheck(app, {
      provider: new CustomProvider({
        getToken: async () => {
          const tokenResult = await getNativeAppCheckToken(nativeAppCheck, false);
          return {
            token: tokenResult.token,
            // 50 minute fallback TTL keeps Firebase JS SDK refresh behavior healthy.
            expireTimeMillis: Date.now() + 50 * 60 * 1000,
          };
        },
      }),
      isTokenAutoRefreshEnabled: true,
    });

    appCheckInitialized = true;
  } catch (error) {
    console.warn('App Check native initialization failed:', error);
  }
};

void initAppCheck();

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