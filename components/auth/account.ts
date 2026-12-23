import {
  GoogleSignin,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import {
  createUserWithEmailAndPassword,
  getAdditionalUserInfo,
  GoogleAuthProvider,
  signInWithCredential,
  signInWithEmailAndPassword,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db } from '@/firebase/firebaseConfig';
import { logSignupFail, logSignupStart, logSignupSuccess } from '../analytics';
import {
  refreshUser,
  startOnboarding,
  whenSignedOut,
} from '../session/session';
import {
  errorCode,
  NO_CONNECTION,
  problemFor,
  UNKNOWN,
  type AuthProblem,
} from './authMessages';
import { cleanEmail, cleanName } from './fields';
import { sendConfirmation } from './verification';

/**
 * Signing in and creating an account. Each returns what went wrong, or null.
 * When it works, the session notices and the screens move on by themselves.
 */

const GOOGLE_WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID });

/**
 * Stores the public part of a new account. Not waited for, because without a
 * connection it only finishes once there is one again.
 */
function saveProfile(user: User, displayName: string): void {
  setDoc(
    doc(db, 'users', user.uid),
    {
      uid: user.uid,
      email: user.email ?? '',
      displayName,
      createdAt: serverTimestamp(),
      pushToken: null,
    },
    { merge: true },
  ).catch((error) =>
    console.warn('Could not save the new profile', errorCode(error)),
  );
}

export async function signInWithEmail(
  email: string,
  password: string,
): Promise<AuthProblem | null> {
  try {
    await whenSignedOut();
    await signInWithEmailAndPassword(auth, cleanEmail(email), password);
    return null;
  } catch (error) {
    return problemFor(error);
  }
}

export async function createAccount(form: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthProblem | null> {
  const name = cleanName(form.name);
  logSignupStart('email');
  let user: User;
  try {
    await whenSignedOut();
    ({ user } = await createUserWithEmailAndPassword(
      auth,
      cleanEmail(form.email),
      form.password,
    ));
  } catch (error) {
    const code = errorCode(error);
    logSignupFail(
      'email',
      code === 'auth/email-already-in-use'
        ? 'email_in_use'
        : code === 'auth/invalid-email'
          ? 'invalid_email'
          : code === 'auth/weak-password'
            ? 'weak_password'
            : 'network_or_unknown',
    );
    return problemFor(error);
  }

  // The account exists from here on. The rest can be repeated later, so a
  // failure must not look as if signing up had failed.
  startOnboarding(user.uid);
  logSignupSuccess('email');
  await Promise.allSettled([
    updateProfile(user, { displayName: name }).then(refreshUser),
    sendConfirmation(),
  ]);
  saveProfile(user, name);
  return null;
}

/** Returns a problem, or null when it worked or the person changed their mind. */
export async function continueWithGoogle(): Promise<AuthProblem | null> {
  const problem = (text: string): AuthProblem => ({ field: 'form', text });
  try {
    await whenSignedOut();
    await GoogleSignin.hasPlayServices();
    const answer = await GoogleSignin.signIn();
    // Closing the Google window is a decision, not an error.
    if (answer.type !== 'success') return null;
    if (!answer.data.idToken) throw new Error('Google returned no id token');

    logSignupStart('google');
    const result = await signInWithCredential(
      auth,
      GoogleAuthProvider.credential(answer.data.idToken),
    );
    if (getAdditionalUserInfo(result)?.isNewUser) {
      startOnboarding(result.user.uid);
      saveProfile(result.user, result.user.displayName ?? '');
      logSignupSuccess('google');
    }
    return null;
  } catch (error) {
    const code = errorCode(error);
    if (
      code === statusCodes.SIGN_IN_CANCELLED ||
      code === statusCodes.IN_PROGRESS
    )
      return null;
    if (code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
      return problem(
        'Google sign-in needs Google Play services. Use your email instead.',
      );
    }
    // 7 is how Google says that it could not reach its server.
    if (code === '7' || code === 'NETWORK_ERROR') return problem(NO_CONNECTION);
    if (code.startsWith('auth/')) return problemFor(error);
    // Usually 10, "developer error": this build is not registered with Google.
    console.warn('Google sign-in failed', code || error);
    logSignupFail('google', 'google_config_mismatch');
    return problem(
      code === '10' || String(error).includes('DEVELOPER_ERROR')
        ? 'Google sign-in does not work in this version of the app. Use your email instead.'
        : UNKNOWN,
    );
  }
}
