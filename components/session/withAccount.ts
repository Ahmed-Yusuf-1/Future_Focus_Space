import { Alert } from 'react-native';
import { router, type Href } from 'expo-router';
import { getSession } from './session';
import { homeFor, pathTo } from './stage';

/**
 * Opens something that needs the server, and with it an account. Someone who
 * is trying the timer hears why, and how to go on.
 */
export function withAccount(what: string, open: () => void): void {
  const { stage } = getSession();
  if (stage === 'ready') return open();

  const isGuest = stage === 'guest';
  const goOn = () => {
    if (isGuest) router.push('/signup');
    // The page they came from, not a second one on top.
    else router.dismissTo(pathTo(homeFor(stage)) as Href);
  };
  Alert.alert(
    isGuest ? 'This needs a free account' : 'Finish your account first',
    isGuest
      ? `${what} needs an account. Your timer and minutes so far come with you.`
      : `${what} works once your account is ready.`,
    [
      { text: 'Not now', style: 'cancel' },
      { text: isGuest ? 'Create account' : 'Continue', onPress: goOn },
    ],
    // On Android the back button would otherwise do nothing.
    { cancelable: true },
  );
}
