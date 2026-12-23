import { useEffect, useState } from 'react';
import * as SplashScreen from 'expo-splash-screen';

/**
 * Keeps the splash until the first real screen has been drawn under it.
 * Returns whether that has happened, so the first screen can appear in place
 * instead of sliding in.
 */
export function useHideSplash(isFirstScreenShown: boolean): boolean {
  const [isHidden, setIsHidden] = useState(false);

  useEffect(() => {
    if (!isFirstScreenShown || isHidden) return;
    // One frame to hand the screen to the phone, one for it to be drawn.
    let second = 0;
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => {
        SplashScreen.hide();
        setIsHidden(true);
      });
    });
    return () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
    };
  }, [isFirstScreenShown, isHidden]);

  return isHidden;
}
