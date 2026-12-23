import { Platform } from 'react-native';
import {
  getToken as getNativeToken,
  initializeAppCheck as startNative,
} from '@react-native-firebase/app-check';
import type { FirebaseApp } from 'firebase/app';
import {
  CustomProvider,
  initializeAppCheck,
  ReCaptchaV3Provider,
} from 'firebase/app-check';

/**
 * App Check proves to the server that a call comes from this app, on a real
 * phone. Google (Play Integrity) or Apple (App Attest) gives out the proof.
 */

/**
 * scripts/test-apk.mjs sets this for a build that is not from a store, which
 * Google and Apple do not vouch for. The gate refuses it in any env file, and
 * without it a release build drops the debug half entirely.
 */
const usesDebugProof =
  __DEV__ || process.env.EXPO_PUBLIC_APP_CHECK_DEBUG_BUILD === '1';

const GIVE_UP_AFTER_MS = 10_000;

/** When this proof ends, minus a minute, so that it does not end on the way. */
export function validUntil(token: string, now = Date.now()): number {
  try {
    const [, payload] = token.split('.');
    const { exp } = JSON.parse(
      atob(payload.replace(/-/g, '+').replace(/_/g, '/')),
    );
    if (typeof exp === 'number') return exp * 1000 - 60_000;
  } catch {
    // Not readable. Asking again soon is always right.
  }
  return now + 5 * 60_000;
}

/** Without Google Play, for example, no answer may ever come. */
function orGiveUp<T>(work: Promise<T>): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const tooLate = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error('App Check did not answer')),
      GIVE_UP_AFTER_MS,
    );
  });
  return Promise.race([work, tooLate]).finally(() => clearTimeout(timer));
}

/**
 * Has to run before anything else uses the Firebase app, so that the very
 * first request already waits for the proof. A failure stops nothing here: the
 * server decides what it accepts without one.
 */
export function startAppCheck(app: FirebaseApp): void {
  try {
    start(app);
  } catch (error) {
    console.warn('App Check did not start', error);
  }
}

function start(app: FirebaseApp): void {
  if (Platform.OS === 'web') {
    const siteKey = process.env.EXPO_PUBLIC_FIREBASE_RECAPTCHA_V3_SITE_KEY;
    if (!siteKey) return;
    initializeAppCheck(app, {
      provider: new ReCaptchaV3Provider(siteKey),
      isTokenAutoRefreshEnabled: true,
    });
    return;
  }

  const native = startNative(undefined, {
    provider: {
      providerOptions: usesDebugProof
        ? {
            android: {
              provider: 'debug',
              debugToken: process.env.EXPO_PUBLIC_APP_CHECK_DEBUG_TOKEN_ANDROID,
            },
            apple: { provider: 'debug' },
          }
        : {
            android: { provider: 'playIntegrity' },
            apple: { provider: 'appAttestWithDeviceCheckFallback' },
          },
    },
    isTokenAutoRefreshEnabled: true,
  });

  initializeAppCheck(app, {
    provider: new CustomProvider({
      getToken: async () => {
        const { token } = await orGiveUp(getNativeToken(native));
        return { token, expireTimeMillis: validUntil(token) };
      },
    }),
    // The native side keeps a fresh one. Doing it here as well would ask for a
    // newer one over and over, and get the same.
    isTokenAutoRefreshEnabled: false,
  });
}
