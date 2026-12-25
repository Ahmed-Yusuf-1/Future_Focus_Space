import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { getNotificationsEnabled } from './notificationSettings';

export interface StudyEvent {
  id: string;
  title: string;
  dateKey: string;
  time: string;
  durationMinutes: number;
  technique: string;
  techniqueSummary?: string;
  notes?: string;
  reminderNotificationId?: string;
}

export const CALENDAR_EVENTS_STORAGE_KEY = 'calendar.events.v1';
const CHANNEL_ID = 'focus-alerts-calendar-events';

export const isStoredStudyEvent = (value: unknown): value is StudyEvent => {
  if (!value || typeof value !== 'object') return false;
  const event = value as Partial<StudyEvent>;
  return (
    typeof event.id === 'string' &&
    typeof event.title === 'string' &&
    typeof event.dateKey === 'string' &&
    typeof event.time === 'string' &&
    typeof event.durationMinutes === 'number' &&
    typeof event.technique === 'string'
  );
};

export const toEventDateTime = (dateKey: string, time: string) => {
  const [year, month, day] = dateKey.split('-').map(Number);
  const [hours, minutes] = time.split(':').map(Number);
  return new Date(
    year,
    (month ?? 1) - 1,
    day ?? 1,
    hours ?? 0,
    minutes ?? 0,
    0,
    0,
  );
};

export async function configureReminderChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'calendar-events',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'default',
    vibrationPattern: [0, 250, 250, 250],
    enableVibrate: true,
  });
}

const isStillToCome = (event: StudyEvent) =>
  toEventDateTime(event.dateKey, event.time).getTime() > Date.now();

function schedule(event: StudyEvent, identifier?: string): Promise<string> {
  return Notifications.scheduleNotificationAsync({
    identifier,
    content: {
      title: 'Study session starts now',
      body: `${event.title} (${event.technique}) is ready.`,
      data: {
        eventId: event.id,
        dateKey: event.dateKey,
        time: event.time,
        technique: event.technique,
        source: 'calendar-event',
      },
      sound: true,
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: toEventDateTime(event.dateKey, event.time),
      channelId: CHANNEL_ID,
    },
  });
}

/** Sets the reminder for a new event, and asks for permission if needed. */
export async function scheduleEventReminder(
  event: StudyEvent,
): Promise<string | null> {
  if (!isStillToCome(event)) return null;
  const { granted } = await Notifications.getPermissionsAsync();
  if (!granted && !(await Notifications.requestPermissionsAsync()).granted)
    return null;
  return schedule(event);
}

/**
 * Sets the reminders again after they were cleared by signing out. They keep
 * their ids, so nothing has to be saved. The calendar may be open already, and
 * writing to it from here could undo what was just added.
 */
export async function restoreEventReminders(): Promise<void> {
  const stored = await AsyncStorage.getItem(CALENDAR_EVENTS_STORAGE_KEY);
  if (!stored || !(await getNotificationsEnabled())) return;
  const { granted } = await Notifications.getPermissionsAsync();
  if (!granted) return;

  const events = (JSON.parse(stored) as unknown[]).filter(isStoredStudyEvent);
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  const known = new Set(scheduled.map(({ identifier }) => identifier));
  const missing = events.filter(
    ({ reminderNotificationId: id, ...event }) =>
      id && !known.has(id) && isStillToCome(event),
  );
  if (missing.length === 0) return;

  await configureReminderChannel();
  await Promise.all(
    missing.map((event) => schedule(event, event.reminderNotificationId)),
  );
}
