import { useEffect } from 'react';
import { useRouter, type Href } from 'expo-router';
import { takeHeldLink } from '@/components/session/openedLink';
import type { Session } from '@/components/session/session';

/** Opens a link that had to wait, as soon as the person is allowed to go there. */
export function useHeldLink({ stage, user }: Session, isLaunched: boolean) {
  const router = useRouter();
  const uid = user?.uid;

  useEffect(() => {
    if (stage !== 'ready' || !uid || !isLaunched) return;
    const path = takeHeldLink(uid);
    if (path) router.push(path as Href);
  }, [stage, uid, isLaunched, router]);
}
