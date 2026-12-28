import * as Notifications from 'expo-notifications';
import { getSettings } from './settings';

/** Shows or plans a notification, unless they are turned off in the app. */
export async function scheduleNotificationIfEnabled(
  request: Notifications.NotificationRequestInput,
): Promise<string | null> {
  const { notifications, sound } = await getSettings();
  if (!notifications) return null;
  return Notifications.scheduleNotificationAsync({
    ...request,
    content: {
      ...request.content,
      sound: sound ? request.content.sound : false,
    },
  });
}
