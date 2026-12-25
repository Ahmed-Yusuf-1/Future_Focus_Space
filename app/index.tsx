import { useState } from 'react';
import { Redirect, type Href } from 'expo-router';
import { getSignUpDraft, useSession } from '@/components/session/session';
import { homeFor, pathTo } from '@/components/session/stage';
import { takeLaunchNotification } from '@/components/usePushNotifications';

/**
 * The app opens here and goes straight on, while the splash is still up: to
 * what a tapped notification is about, or to the home of this moment.
 */
export default function Index() {
  const { stage } = useSession();
  const [notified] = useState(takeLaunchNotification);
  const home = homeFor(stage, { hasSignUpDraft: getSignUpDraft() !== null });
  return <Redirect href={(notified ?? pathTo(home)) as Href} />;
}
