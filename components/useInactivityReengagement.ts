import { useCallback, useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase/firebaseConfig';
import { INACTIVITY_REENGAGEMENT_SECONDS } from '@/constants/Engagement';
import type { SessionUser } from './session/sessionUser';
import { getNotificationsEnabled, getSoundEffectsEnabled, scheduleNotificationIfEnabled } from './notificationSettings';

// Notification metadata and platform channel identifiers for re-engagement reminders.
const INACTIVITY_NOTIFICATION_TYPE = 'inactivity-reengagement';
const REENGAGEMENT_CHANNEL_ID = 'reengagement';
const REENGAGEMENT_SILENT_CHANNEL_ID = 'reengagement-silent';
const LAST_ACTIVE_THROTTLE_MS = 60 * 1000;

// Candidate notification copy rotated to reduce repetition.
const REENGAGEMENT_MESSAGES = [
  {
    title: 'Ready to focus again?',
    body: 'Your goals are waiting. Start a short focus session now.',
  },
  {
    title: 'Quick comeback challenge',
    body: 'Open Focus Space and complete one Pomodoro today.',
  },
  {
    title: 'Stay consistent 🎯',
    body: 'A small study session now keeps your momentum strong.',
  },
];

// Selects one random reminder message for the next notification.
function getRandomMessage() {
  return REENGAGEMENT_MESSAGES[Math.floor(Math.random() * REENGAGEMENT_MESSAGES.length)];
}

// Tracks app state and schedules a reminder when the user is inactive.
export function useInactivityReengagement(user: SessionUser | null, activityKey: string) {
  const appStateRef = useRef(AppState.currentState);
  const lastActiveWriteRef = useRef<number>(0);

  // Removes any previously scheduled inactivity reminders.
  const cancelInactivityNotifications = useCallback(async () => {
    const scheduled = await Notifications.getAllScheduledNotificationsAsync();
    const inactivityIds = scheduled
      .filter(
        item => item.content.data?.type === INACTIVITY_NOTIFICATION_TYPE,
      )
      .map(item => item.identifier);

    await Promise.all(inactivityIds.map(id => Notifications.cancelScheduledNotificationAsync(id)));
  }, []);

  const writeLastActive = useCallback(async () => {
    if (!user) return;

    const now = Date.now();
    if (now - lastActiveWriteRef.current < LAST_ACTIVE_THROTTLE_MS) {
      return;
    }

    lastActiveWriteRef.current = now;
    // Not waited for: without a connection it only finishes when one returns.
    void setDoc(
      doc(db, 'users', user.uid),
      {
        lastActive: now,
      },
      { merge: true },
    ).catch(() => {});
  }, [user]);

  // Schedules a one-time reminder after the configured inactivity window.
  const scheduleInactivityNotification = useCallback(async () => {
    const notificationsEnabled = await getNotificationsEnabled();
    if (!notificationsEnabled) {
      await cancelInactivityNotifications();
      return;
    }

    const soundEnabled = await getSoundEffectsEnabled();

    const { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') return;

    await cancelInactivityNotifications();
    const message = getRandomMessage();

    await scheduleNotificationIfEnabled({
      content: {
        title: message.title,
        body: message.body,
        sound: soundEnabled ? 'default' : false,
        data: { type: INACTIVITY_NOTIFICATION_TYPE },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
        seconds: INACTIVITY_REENGAGEMENT_SECONDS,
        channelId: soundEnabled ? REENGAGEMENT_CHANNEL_ID : REENGAGEMENT_SILENT_CHANNEL_ID,
        repeats: false,
      },
    });
  }, [cancelInactivityNotifications]);

  useEffect(() => {
    if (!user) {
      cancelInactivityNotifications();
      return;
    }

    if (Platform.OS === 'android') {
      Notifications.setNotificationChannelAsync(REENGAGEMENT_CHANNEL_ID, {
        name: 'reengagement',
        importance: Notifications.AndroidImportance.DEFAULT,
        sound: 'default',
      });

      Notifications.setNotificationChannelAsync(REENGAGEMENT_SILENT_CHANNEL_ID, {
        name: 'reengagement-silent',
        importance: Notifications.AndroidImportance.DEFAULT,
        sound: null,
      });
    }

    writeLastActive();
    cancelInactivityNotifications();

    const subscription = AppState.addEventListener('change', async nextState => {
      const previousState = appStateRef.current;
      appStateRef.current = nextState;

      if (previousState === 'active' && nextState.match(/inactive|background/)) {
        await writeLastActive();
        await scheduleInactivityNotification();
      }

      if (previousState?.match(/inactive|background/) && nextState === 'active') {
        await cancelInactivityNotifications();
        await writeLastActive();
      }
    });

    return () => {
      subscription.remove();
    };
  }, [user, writeLastActive, scheduleInactivityNotification, cancelInactivityNotifications]);

  useEffect(() => {
    if (!user) return;
    if (appStateRef.current !== 'active') return;
    writeLastActive();
  }, [user, activityKey, writeLastActive]);
}
