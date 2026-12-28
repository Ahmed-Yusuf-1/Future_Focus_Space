import { useEffect } from 'react';
import { AppState, Platform } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { router, usePathname, type Href } from 'expo-router';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase/firebaseConfig';
import { updateEventReminders } from './calendarReminders';
import { whereToOpen } from './session/openedLink';
import { getSession, type Session } from './session/session';
import { getSettings, onSettingChange } from './settings';
import { getTechniqueRoute } from './studyTechniqueRoutes';
import { isDeepSignal, isTimerOnScreen, isTimerSignal } from './timer/signals';

const INVITE_NOTIFICATION_CHANNEL_ID = 'focus-alerts-invites';
const LEGACY_EAS_PROJECT_IDS = ['61e1ae1b-2078-4c34-ad5f-6ff41a019a7b'];

Notifications.setNotificationHandler({
  handleNotification: async ({ request }) => {
    const settings = await getSettings();
    // The timer page shows and plays the end of a session itself.
    const isWanted =
      settings.notifications &&
      !(isTimerSignal(request.content.data) && isTimerOnScreen());
    return {
      shouldPlaySound: isWanted && settings.sound,
      shouldSetBadge: false,
      shouldShowBanner: isWanted,
      shouldShowList: isWanted,
    };
  },
});

function textIn(data: unknown, name: string): string | undefined {
  const value = (data as Record<string, unknown> | null | undefined)?.[name];
  return typeof value === 'string' && value.trim() ? value : undefined;
}

/** The screen a notification leads to, or null when it only opens the app. */
export function routeForNotification(data: unknown): string | null {
  const invite = textIn(data, 'inviteId');
  if (invite) return `/pomodoro?invite=${encodeURIComponent(invite)}`;

  if (isDeepSignal(data)) return '/deepWork';
  if (isTimerSignal(data)) return '/pomodoro';

  const technique = textIn(data, 'technique');
  const techniqueRoute = technique
    ? getTechniqueRoute(technique, textIn(data, 'title'))
    : null;
  if (techniqueRoute) return techniqueRoute;

  return textIn(data, 'source') === 'calendar-event'
    ? '/(tabs)/calendar'
    : null;
}

let lastOpenedNotification: string | null = null;

/** Where a tap leads now, or null when it only opens the app. Works once. */
function takeTarget({
  notification,
}: Notifications.NotificationResponse): string | null {
  const { identifier, content } = notification.request;
  // The same tap can be reported more than once.
  if (lastOpenedNotification === identifier) return null;
  lastOpenedNotification = identifier;
  Notifications.clearLastNotificationResponse();

  const route = routeForNotification(content.data);
  if (!route) return null;

  const { user } = getSession();
  const recipient = textIn(content.data, 'recipientUid');
  if (recipient && user && recipient !== user.uid) return null;
  return whereToOpen(route, recipient);
}

/** For the start of the app: where the tap that started it leads. */
export function takeLaunchNotification(): string | null {
  const response = Notifications.getLastNotificationResponse();
  return response ? takeTarget(response) : null;
}

export function usePushNotifications(
  { stage, user }: Session,
  isLaunched: boolean,
) {
  const pathname = usePathname();
  const uid = user?.uid;

  useEffect(() => {
    // Until then the start screen decides, see takeLaunchNotification().
    if (!isLaunched) return;

    const open = (response: Notifications.NotificationResponse) => {
      const target = takeTarget(response);
      if (!target) return;
      const invite = textIn(
        response.notification.request.content.data,
        'inviteId',
      );
      if (invite && pathname === '/pomodoro' && target.startsWith(pathname))
        router.setParams({ invite });
      else if (pathname !== target) router.push(target as Href);
    };
    const received = Notifications.addNotificationReceivedListener(
      (notification) => {
        const { data } = notification.request.content;
        const recipient = textIn(data, 'recipientUid');
        if (recipient && uid && recipient !== uid) return;
        const invite = textIn(data, 'inviteId');
        // The timer opens an invitation in place when it is already on screen.
        if (invite && pathname === '/pomodoro') router.setParams({ invite });
      },
    );
    const opened = Notifications.addNotificationResponseReceivedListener(open);
    // A tap that came while nobody was listening.
    const missed = Notifications.getLastNotificationResponse();
    if (missed) open(missed);

    return () => {
      received.remove();
      opened.remove();
    };
  }, [pathname, uid, isLaunched]);

  useEffect(() => {
    if (stage !== 'ready' || !uid) return;

    const sync = async () => {
      if ((await getSettings()).notifications) await registerThisPhone(uid);
      else
        await setDoc(
          doc(db, 'users', uid),
          { pushToken: null },
          { merge: true },
        );
    };
    const report = (error: unknown) =>
      console.warn('Push registration failed', error);

    sync().catch(report);
    return onSettingChange((name) => {
      if (name === 'notifications') sync().catch(report);
    });
  }, [stage, uid]);

  useEffect(() => {
    const settings = onSettingChange((name) => {
      if (name === 'notifications' || name === 'sound')
        void updateEventReminders();
    });
    // The phone may have been allowed to show them, or be in another time zone.
    const appState = AppState.addEventListener('change', (nowIn) => {
      if (nowIn === 'active') void updateEventReminders();
    });
    return () => {
      settings();
      appState.remove();
    };
  }, []);
}

/**
 * Asks to show notifications, at a moment when the person sees why. Returns
 * whether they are allowed. Asking again after a "no" does nothing.
 */
export async function askToNotify(): Promise<boolean> {
  try {
    if (!(await getSettings()).notifications) return false;
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    if (!current.canAskAgain) return false;
    // Android only shows the question once the app has a channel.
    await createInviteChannel();
    const { granted } = await Notifications.requestPermissionsAsync();
    const { stage, user } = getSession();
    if (granted && stage === 'ready' && user)
      void registerThisPhone(user.uid).catch(() => {});
    return granted;
  } catch {
    return false;
  }
}

async function createInviteChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(
    INVITE_NOTIFICATION_CHANNEL_ID,
    {
      name: 'focus-alerts',
      importance: Notifications.AndroidImportance.MAX,
      sound: 'default',
      vibrationPattern: [0, 250, 250, 250],
      enableVibrate: true,
      lightColor: '#FF231F7C',
    },
  );
}

/** Lets invitations reach this phone, if notifications are already allowed. */
async function registerThisPhone(uid: string): Promise<void> {
  if (!Device.isDevice) return;
  const { granted } = await Notifications.getPermissionsAsync();
  if (!granted) return;
  await createInviteChannel();

  const configured = String(
    Constants?.expoConfig?.extra?.eas?.projectId ??
      Constants?.easConfig?.projectId ??
      '',
  ).trim();
  // The current project first, then older ones that some phones registered with.
  const projectIds = [
    ...new Set([configured, ...LEGACY_EAS_PROJECT_IDS]),
  ].filter(Boolean);

  for (const projectId of projectIds) {
    try {
      const { data: pushToken } = await Notifications.getExpoPushTokenAsync({
        projectId,
      });
      if (!pushToken) continue;
      // They may have signed out while the token was being fetched.
      if (getSession().user?.uid !== uid) return;
      await setDoc(
        doc(db, 'users', uid),
        {
          pushProjectId: projectId,
          pushToken,
          lastActive: Date.now(),
        },
        { merge: true },
      );
      return;
    } catch (error) {
      console.warn('Push token fetch failed for projectId', projectId, error);
    }
  }
}
