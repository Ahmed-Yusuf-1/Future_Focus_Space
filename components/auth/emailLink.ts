import { Alert } from 'react-native';
import { applyActionCode } from 'firebase/auth';
import { auth } from '@/firebase/firebaseConfig';
import { refreshUser } from '@/components/session/session';

/** The code in a "confirm your email" link, or null for any other link. */
export function emailCodeIn(url: string): string | null {
  const query = url.split('#')[0].split('?')[1];
  if (!query) return null;
  const values = new Map(
    query.split('&').map((pair) => {
      const [name, ...value] = pair.split('=');
      return [name, value.join('=')] as const;
    }),
  );
  const mode = values.get('mode');
  if (mode !== 'verifyEmail' && mode !== 'verifyAndChangeEmail') return null;
  try {
    return decodeURIComponent(values.get('oobCode') ?? '') || null;
  } catch {
    return null;
  }
}

/**
 * Confirms an address when its link opens the app. New emails open a web page
 * instead, but emails that were sent earlier can still arrive here.
 */
export function openEmailLink(url: string): boolean {
  const code = emailCodeIn(url);
  if (!code) return false;
  void confirm(code);
  return true;
}

async function confirm(code: string): Promise<void> {
  try {
    await applyActionCode(auth, code);
    await auth.currentUser?.reload();
    refreshUser();
    Alert.alert('Email confirmed', 'Your email address is confirmed.');
  } catch {
    Alert.alert(
      'This link no longer works',
      'It may have been used already or be too old. Sign in to get a new one.',
    );
  }
}
