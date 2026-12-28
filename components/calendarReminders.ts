import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { startOf } from './calendar/days';
import { currentPerson } from './data/database';
import { dateKeyOf } from './data/dates';
import { readEvents, type StudyEvent } from './data/events';
import { getSettings } from './settings';

/**
 * Reminders for what is planned in the calendar.
 *
 * The calendar is what counts. After every change to it, to the settings or to
 * who is signed in, the reminders are compared with it and put right.
 */

const SOURCE = 'calendar-event';
const CHANNEL_ID = 'focus-alerts-calendar-events';
/** Sound belongs to the channel on Android, so silence needs its own. */
const SILENT_CHANNEL_ID = 'focus-alerts-calendar-events-silent';
/** iOS keeps 64 for the whole app. The next ones follow as these pass. */
const MOST = 50;

async function createChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;
  const channel = {
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
    enableVibrate: true,
  };
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    ...channel,
    name: 'calendar-events',
    sound: 'default',
  });
  await Notifications.setNotificationChannelAsync(SILENT_CHANNEL_ID, {
    ...channel,
    name: 'calendar-events-silent',
    sound: null,
  });
}

const dataFor = (event: StudyEvent, sound: boolean) => ({
  source: SOURCE,
  eventId: event.id,
  title: event.title,
  // Also changes when the phone goes to another time zone.
  at: startOf(event),
  technique: event.technique,
  sound,
});
type ReminderData = ReturnType<typeof dataFor>;

const isSame = (wanted: ReminderData, found: Record<string, unknown> = {}) =>
  Object.entries(wanted).every(([name, value]) => found[name] === value);

async function putRight(): Promise<void> {
  const person = currentPerson();
  const { notifications, sound } = await getSettings();
  const isAllowed =
    person !== null &&
    notifications &&
    (await Notifications.getPermissionsAsync()).granted;

  const events = isAllowed ? await readEvents(dateKeyOf(new Date())) : [];
  const wanted = new Map(
    events
      .filter((event) => startOf(event) > Date.now())
      .slice(0, MOST)
      .map((event) => [`event-${event.id}`, dataFor(event, sound)]),
  );

  const planned = await Notifications.getAllScheduledNotificationsAsync();
  for (const { identifier, content } of planned) {
    if (content.data?.source !== SOURCE) continue;
    const reminder = wanted.get(identifier);
    if (reminder && isSame(reminder, content.data)) wanted.delete(identifier);
    else await Notifications.cancelScheduledNotificationAsync(identifier);
  }
  if (wanted.size === 0) return;

  await createChannels();
  for (const [identifier, data] of wanted) {
    // Signed out in the meantime: they name what someone studies.
    if (currentPerson() !== person) return;
    await Notifications.scheduleNotificationAsync({
      identifier,
      content: {
        title: 'Study session starts now',
        body: `${data.title} (${data.technique}) is ready.`,
        data,
        sound,
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: new Date(data.at),
        channelId: sound ? CHANNEL_ID : SILENT_CHANNEL_ID,
      },
    });
  }
}

let last: Promise<void> = Promise.resolve();

/** Never fails. What did not work is put right the next time. */
export function updateEventReminders(): Promise<void> {
  last = last.then(putRight).catch((error) => {
    console.warn('Could not update the reminders', error);
  });
  return last;
}

/** For the first event: asks at a moment when the person sees what it is for. */
export async function askForReminders(): Promise<void> {
  const { notifications } = await getSettings();
  if (!notifications) return;
  const { granted, canAskAgain } = await Notifications.getPermissionsAsync();
  if (granted || !canAskAgain) return;
  // Android only shows the question once the app has a channel.
  await createChannels();
  await Notifications.requestPermissionsAsync();
}

/** What keeps the reminders from coming, or null when they will. */
export async function whyNoReminders(): Promise<'setting' | 'phone' | null> {
  if (!(await getSettings()).notifications) return 'setting';
  const { granted } = await Notifications.getPermissionsAsync();
  return granted ? null : 'phone';
}
