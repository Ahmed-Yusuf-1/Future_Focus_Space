import * as Notifications from 'expo-notifications';
import {
  askForReminders,
  updateEventReminders,
  whyNoReminders,
} from '../calendarReminders';
import { switchTo } from '../data/database';
import { dateKeyOf } from '../data/dates';
import { saveEvent, deleteEvent } from '../data/events';
import { changeSetting } from '../settings';

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

// A phone that keeps what is planned, like the real one.
let planned;
let permission;
jest.mock('expo-notifications', () => ({
  AndroidImportance: { HIGH: 4 },
  SchedulableTriggerInputTypes: { DATE: 'date' },
  setNotificationChannelAsync: jest.fn(async () => null),
  getPermissionsAsync: jest.fn(),
  requestPermissionsAsync: jest.fn(),
  getAllScheduledNotificationsAsync: jest.fn(),
  scheduleNotificationAsync: jest.fn(),
  cancelScheduledNotificationAsync: jest.fn(),
}));

const inDays = (days) => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return dateKeyOf(date);
};
const event = (id, more = {}) => ({
  id,
  title: 'Biology',
  dateKey: inDays(1),
  time: '10:00',
  durationMinutes: 45,
  technique: 'Active Recall',
  techniqueSummary: null,
  notes: null,
  ...more,
});
const ids = () => [...planned.keys()].sort();

let people = 0;
beforeEach(async () => {
  planned = new Map();
  permission = { granted: true, canAskAgain: true };
  jest.clearAllMocks();
  Notifications.getPermissionsAsync.mockImplementation(async () => permission);
  Notifications.getAllScheduledNotificationsAsync.mockImplementation(
    async () => [...planned.values()],
  );
  Notifications.scheduleNotificationAsync.mockImplementation(
    async (request) => {
      planned.set(request.identifier, request);
      return request.identifier;
    },
  );
  Notifications.cancelScheduledNotificationAsync.mockImplementation(
    async (id) => {
      planned.delete(id);
    },
  );
  await switchTo(`person-${(people += 1)}`);
  await changeSetting('notifications', true);
  await changeSetting('sound', true);
});

test('follow the calendar', async () => {
  await saveEvent(event('a'));
  await saveEvent(event('b', { dateKey: inDays(3) }));
  await saveEvent(event('past', { dateKey: inDays(-1) }));
  await saveEvent(
    event('earlier today', { dateKey: inDays(0), time: '00:00' }),
  );
  await updateEventReminders();
  expect(ids()).toEqual(['event-a', 'event-b']);
  expect(planned.get('event-a')).toMatchObject({
    content: { body: 'Biology (Active Recall) is ready.', sound: true },
    trigger: { channelId: 'focus-alerts-calendar-events' },
  });
  await deleteEvent('a');
  await updateEventReminders();
  expect(ids()).toEqual(['event-b']);
});

test('are not set again when nothing has changed', async () => {
  await saveEvent(event('a'));
  await updateEventReminders();
  await updateEventReminders();
  expect(Notifications.scheduleNotificationAsync).toHaveBeenCalledTimes(1);
});

test('come at the new time after a change, and in another time zone', async () => {
  await saveEvent(event('a'));
  await updateEventReminders();
  await saveEvent(event('a', { time: '11:00' }));
  await updateEventReminders();
  expect(planned.get('event-a').trigger.date.getHours()).toBe(11);

  // As if it had been set two hours further east.
  const { data } = planned.get('event-a').content;
  const right = data.at;
  data.at -= 2 * 60 * 60 * 1000;
  await updateEventReminders();
  expect(planned.get('event-a').trigger.date.getTime()).toBe(right);
});

test('say why they do not come', async () => {
  expect(await whyNoReminders()).toBeNull();
  permission = { granted: false, canAskAgain: false };
  expect(await whyNoReminders()).toBe('phone');
  await changeSetting('notifications', false);
  expect(await whyNoReminders()).toBe('setting');
});

test('replace those of an older version and leave others alone', async () => {
  planned.set('old', {
    identifier: 'old',
    content: { data: { source: 'calendar-event', eventId: 'a' } },
  });
  planned.set('timer', { identifier: 'timer', content: { data: null } });
  await saveEvent(event('a'));
  await updateEventReminders();
  expect(ids()).toEqual(['event-a', 'timer']);
});

test('become silent with the sound, and do not disappear', async () => {
  await saveEvent(event('a'));
  await updateEventReminders();
  await changeSetting('sound', false);
  await updateEventReminders();
  expect(planned.get('event-a')).toMatchObject({
    content: { sound: false },
    trigger: { channelId: 'focus-alerts-calendar-events-silent' },
  });
});

test('go with notifications, and come back with them', async () => {
  await saveEvent(event('a'));
  await updateEventReminders();
  await changeSetting('notifications', false);
  await updateEventReminders();
  expect(ids()).toEqual([]);
  await changeSetting('notifications', true);
  await updateEventReminders();
  expect(ids()).toEqual(['event-a']);
});

test('leave with the person, also in the middle of being set', async () => {
  await saveEvent(event('a'));
  await saveEvent(event('b'));
  Notifications.scheduleNotificationAsync.mockImplementationOnce(
    async (request) => {
      planned.set(request.identifier, request);
      await switchTo(null);
      planned.clear();
    },
  );
  await updateEventReminders();
  expect(ids()).toEqual([]);
});

test('are limited to the next ones, because iOS keeps only 64', async () => {
  for (let i = 0; i < 60; i += 1)
    await saveEvent(event(`${i}`, { dateKey: inDays(i + 1) }));
  await updateEventReminders();
  expect(planned.size).toBe(50);
  expect(planned.has('event-0')).toBe(true);
  expect(planned.has('event-59')).toBe(false);
});

test('ask once, and only when it can help', async () => {
  permission = { granted: false, canAskAgain: true };
  await askForReminders();
  expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
  permission = { granted: false, canAskAgain: false };
  await askForReminders();
  permission = { granted: true, canAskAgain: true };
  await askForReminders();
  await changeSetting('notifications', false);
  permission = { granted: false, canAskAgain: true };
  await askForReminders();
  expect(Notifications.requestPermissionsAsync).toHaveBeenCalledTimes(1);
});

test('never stop the page that asked for them', async () => {
  jest.spyOn(console, 'warn').mockImplementationOnce(() => {});
  Notifications.getAllScheduledNotificationsAsync.mockRejectedValueOnce(
    new Error('no'),
  );
  await expect(updateEventReminders()).resolves.toBeUndefined();
  await saveEvent(event('a'));
  await updateEventReminders();
  expect(ids()).toEqual(['event-a']);
});
