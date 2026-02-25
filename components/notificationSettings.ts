import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

const NOTIFICATIONS_ENABLED_KEY = 'notificationsEnabled';
const SOUND_EFFECTS_ENABLED_KEY = 'soundEffectsEnabled';

let notificationsEnabledCache: boolean | null = null;
let soundEffectsEnabledCache: boolean | null = null;
const listeners = new Set<(enabled: boolean) => void>();
const soundListeners = new Set<(enabled: boolean) => void>();

function notifyListeners(enabled: boolean) {
  listeners.forEach(listener => listener(enabled));
}

function notifySoundListeners(enabled: boolean) {
  soundListeners.forEach(listener => listener(enabled));
}

export async function getNotificationsEnabled(): Promise<boolean> {
  if (notificationsEnabledCache !== null) {
    return notificationsEnabledCache;
  }

  const value = await AsyncStorage.getItem(NOTIFICATIONS_ENABLED_KEY);
  notificationsEnabledCache = value === null ? true : value === 'true';
  return notificationsEnabledCache;
}

export async function setNotificationsEnabled(enabled: boolean): Promise<void> {
  notificationsEnabledCache = enabled;
  await AsyncStorage.setItem(NOTIFICATIONS_ENABLED_KEY, String(enabled));
  notifyListeners(enabled);
}

export async function getSoundEffectsEnabled(): Promise<boolean> {
  if (soundEffectsEnabledCache !== null) {
    return soundEffectsEnabledCache;
  }

  const value = await AsyncStorage.getItem(SOUND_EFFECTS_ENABLED_KEY);
  soundEffectsEnabledCache = value === null ? true : value === 'true';
  return soundEffectsEnabledCache;
}

export async function setSoundEffectsEnabled(enabled: boolean): Promise<void> {
  soundEffectsEnabledCache = enabled;
  await AsyncStorage.setItem(SOUND_EFFECTS_ENABLED_KEY, String(enabled));
  notifySoundListeners(enabled);
}

export function subscribeNotificationsEnabled(listener: (enabled: boolean) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function subscribeSoundEffectsEnabled(listener: (enabled: boolean) => void): () => void {
  soundListeners.add(listener);
  return () => {
    soundListeners.delete(listener);
  };
}

export async function scheduleNotificationIfEnabled(
  request: Notifications.NotificationRequestInput,
): Promise<string | null> {
  const notificationsEnabled = await getNotificationsEnabled();
  if (!notificationsEnabled) return null;

  const soundEnabled = await getSoundEffectsEnabled();

  return Notifications.scheduleNotificationAsync({
    ...request,
    content: {
      ...request.content,
      sound: soundEnabled ? request.content.sound : false,
    },
  });
}
