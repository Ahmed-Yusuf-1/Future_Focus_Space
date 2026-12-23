import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

/**
 * Whether decoration should hold still: for people who asked for less motion,
 * and while a screen reader is on, because Android reports every moving frame
 * to it as a change on the page.
 */
export function useStillness(): boolean {
  const wantsLessMotion = useReducedMotion();
  const [isReading, setIsReading] = useState(false);

  useEffect(() => {
    let isMounted = true;
    void AccessibilityInfo.isScreenReaderEnabled().then((isOn) => {
      if (isMounted) setIsReading(isOn);
    });
    const change = AccessibilityInfo.addEventListener(
      'screenReaderChanged',
      setIsReading,
    );
    return () => {
      isMounted = false;
      change.remove();
    };
  }, []);

  return wantsLessMotion || isReading;
}
