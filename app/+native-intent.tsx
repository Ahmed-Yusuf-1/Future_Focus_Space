import { openEmailLink } from '@/components/auth/emailLink';
import { loadSession } from '@/components/session/session';
import { whereToOpen } from '@/components/session/openedLink';

/** Sees every link that opens the app before the router does. */
export async function redirectSystemPath({
  path,
  initial,
}: {
  path: string;
  initial: boolean;
}): Promise<string | null> {
  try {
    // An email link is handled where the person already is.
    if (openEmailLink(path)) return initial ? '/' : null;

    await loadSession();
    return whereToOpen(path) ?? (initial ? '/' : null);
  } catch {
    return path;
  }
}
