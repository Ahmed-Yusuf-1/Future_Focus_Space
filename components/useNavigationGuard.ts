import { useCallback, useEffect, useRef } from 'react';

export const DEFAULT_NAVIGATION_GUARD_MS = 700;

export function useNavigationGuard(lockMs: number = DEFAULT_NAVIGATION_GUARD_MS) {
  const isLockedRef = useRef(false);
  const unlockTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (unlockTimeoutRef.current) {
        clearTimeout(unlockTimeoutRef.current);
        unlockTimeoutRef.current = null;
      }
    };
  }, []);

  return useCallback((navigate: () => void) => {
    if (isLockedRef.current) {
      return;
    }

    isLockedRef.current = true;

    if (unlockTimeoutRef.current) {
      clearTimeout(unlockTimeoutRef.current);
    }

    unlockTimeoutRef.current = setTimeout(() => {
      isLockedRef.current = false;
      unlockTimeoutRef.current = null;
    }, lockMs);

    navigate();
  }, [lockMs]);
}
