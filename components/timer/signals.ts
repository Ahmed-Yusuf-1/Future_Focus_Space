import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import { getSettings } from '../settings';
import { comingEnds, type StartsItself, type Timer } from './clock';

/**
 * The notifications at the end of a phase. They are planned ahead with the
 * phone, for every phase that will end if nobody touches it, because the app
 * may be asleep or closed by then.
 */

/** Marks everything that is about the timer. */
export const TIMER_SIGNAL = { source: 'timer' };
const SOUND = 'long_break_time.wav';
const CHANNEL_ID = 'pomodoro-complete';
/** Sound belongs to the channel on Android, so silence needs its own. */
const SILENT_CHANNEL_ID = 'pomodoro-complete-silent';

export const isTimerSignal = (data: unknown) =>
  (data as { source?: unknown } | null)?.source === TIMER_SIGNAL.source;
export const isDeepSignal = (data: unknown) =>
  isTimerSignal(data) && (data as { isDeep?: unknown }).isDeep === true;

let pages = 0;
/**
 * For a page that shows the timer, as long as it is on screen: it needs no
 * notification about that. Counted, because one page may come before the other
 * one has gone.
 */
export function showTimerOnScreen(): () => void {
  pages += 1;
  void putAwaySignals();
  return () => {
    pages -= 1;
  };
}
export const isTimerOnScreen = () => pages > 0;

const isAllowed = async () =>
  (await getSettings()).notifications &&
  (await Notifications.getPermissionsAsync()).granted;

/** Whether a phase that ends now is announced by a notification. */
export const willSignal = async () => !isTimerOnScreen() && (await isAllowed());

async function createChannels(): Promise<void> {
  if (Platform.OS !== 'android') return;
  const channel = {
    importance: Notifications.AndroidImportance.HIGH,
    vibrationPattern: [0, 250, 250, 250],
  };
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    ...channel,
    name: 'Pomodoro Complete',
    sound: SOUND,
  });
  await Notifications.setNotificationChannelAsync(SILENT_CHANNEL_ID, {
    ...channel,
    name: 'Pomodoro Complete Silent',
    sound: null,
  });
}

function textFor(end: ReturnType<typeof comingEnds>[number]) {
  if (end.phase === 'break')
    return { title: 'Break is over', body: 'Time for your next session.' };
  if (end.isDeep)
    return {
      title: 'Deep Work is over',
      body: 'Well done. Take a real break now.',
    };
  return {
    title: 'Session complete',
    body: end.isBeforeLongBreak
      ? 'Well done. Time for the long break.'
      : 'Well done. Time for a break.',
  };
}

async function putRight(
  timer: Timer | null,
  startsItself: StartsItself,
): Promise<void> {
  const settings = await getSettings();
  const isWanted = timer?.endsAt && (await isAllowed());
  const wanted = new Map(
    (isWanted ? comingEnds(timer, startsItself) : []).map((end) => [
      `timer-${end.at}-${end.phase}-${settings.sound}`,
      end,
    ]),
  );

  for (const {
    identifier,
    content,
  } of await Notifications.getAllScheduledNotificationsAsync()) {
    if (!isTimerSignal(content.data) || wanted.delete(identifier)) continue;
    // One that is due this moment is about the phase that has just ended.
    if (timer && Number(content.data?.at) <= Date.now()) continue;
    await Notifications.cancelScheduledNotificationAsync(identifier);
  }
  if (wanted.size === 0) return;

  await createChannels();
  for (const [identifier, end] of wanted) {
    if (end.at <= Date.now()) continue;
    await Notifications.scheduleNotificationAsync({
      identifier,
      content: {
        ...textFor(end),
        sound: settings.sound ? SOUND : false,
        data: { ...TIMER_SIGNAL, at: end.at, isDeep: end.isDeep },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: end.at,
        channelId: settings.sound ? CHANNEL_ID : SILENT_CHANNEL_ID,
        // Never put off to save the battery.
        delivery: 'alarmClock',
      },
    });
  }
}

let newest = 0;
let last: Promise<void> = Promise.resolve();

/** Never fails. What did not work is put right the next time. */
export function updateSignals(
  timer: Timer | null,
  startsItself: StartsItself,
): Promise<void> {
  const number = ++newest;
  last = last
    // Only the newest counts when several changes come at once.
    .then(() => (number === newest ? putRight(timer, startsItself) : undefined))
    .catch((error) => console.warn('Could not plan the signals', error));
  return last;
}

/** Takes the ones that were shown away again. The timer says it better. */
export async function putAwaySignals(): Promise<void> {
  try {
    for (const {
      request,
    } of await Notifications.getPresentedNotificationsAsync())
      if (isTimerSignal(request.content.data))
        await Notifications.dismissNotificationAsync(request.identifier);
  } catch (error) {
    console.warn('Could not put the notifications away', error);
  }
}
