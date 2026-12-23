import { useEffect } from 'react';
import { BackHandler } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { pathTo, type HomeRoute } from '../session/stage';

/**
 * A screen that was opened by a link or a notification has nothing under it.
 * Going back from there leads to the start of the app, not out of it.
 */
export function useBackToHome(screen: string | undefined, home: HomeRoute) {
  const router = useRouter();

  useEffect(() => {
    if (!screen || screen === home) return;
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (router.canGoBack()) return false;
      router.replace(pathTo(home) as Href);
      return true;
    });
    return () => back.remove();
  }, [screen, home, router]);
}
