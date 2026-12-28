import { useEffect, useEffectEvent, useRef, useState } from 'react';
import { AppState } from 'react-native';
import {
  RecordingPresets,
  requestRecordingPermissionsAsync,
  setAudioModeAsync,
  useAudioRecorder,
} from 'expo-audio';
import { readAsStringAsync } from 'expo-file-system/legacy';
import { useNavigation } from 'expo-router';
import { deleteRecordings } from '../recordings';

/**
 * Records for a while at most. Nobody's voice stays on the phone, and the
 * microphone goes off when somebody leaves the page or the app.
 */
export function useRecorder({
  seconds,
  onDone,
  onLeft,
}: {
  seconds: number;
  /** With the recording as base64, or null when there is none. */
  onDone: (audio: string | null) => void;
  onLeft: () => void;
}) {
  const recorder = useAudioRecorder(RecordingPresets.HIGH_QUALITY);
  const navigation = useNavigation();
  /** When it stops by itself, or null while the microphone is off. */
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(seconds);
  /** Between start and stop. Known at once, for a second tap. */
  const isInUse = useRef(false);

  /** Returns what went wrong, or null. */
  const start = async (): Promise<string | null> => {
    if (isInUse.current) return null;
    isInUse.current = true;
    try {
      const { granted } = await requestRecordingPermissionsAsync();
      if (!granted) {
        isInUse.current = false;
        return 'Focus Space needs the microphone for this. You can allow it in the settings of your phone.';
      }
      await setAudioModeAsync({
        allowsRecording: true,
        playsInSilentMode: true,
      });
      await recorder.prepareToRecordAsync();
      recorder.record();
      setSecondsLeft(seconds);
      setEndsAt(Date.now() + seconds * 1000);
      return null;
    } catch (error) {
      isInUse.current = false;
      console.warn('The recording did not start', error);
      return 'The recording did not start. Please try again.';
    }
  };

  const turnOff = async () => {
    isInUse.current = false;
    setEndsAt(null);
    await recorder.stop();
    // Otherwise other sounds stay quiet on an iPhone.
    await setAudioModeAsync({ allowsRecording: false });
  };

  const stop = async () => {
    if (!isInUse.current) return;
    let audio: string | null = null;
    try {
      await turnOff();
      if (recorder.uri)
        audio = await readAsStringAsync(recorder.uri, { encoding: 'base64' });
    } catch (error) {
      console.warn('The recording did not stop', error);
    }
    await deleteRecordings();
    onDone(audio);
  };

  const onTick = useEffectEvent(() => {
    if (endsAt === null) return;
    const left = Math.ceil((endsAt - Date.now()) / 1000);
    if (left > 0) setSecondsLeft(left);
    else void stop();
  });
  useEffect(() => {
    if (endsAt === null) return;
    const ticking = setInterval(() => onTick(), 250);
    return () => clearInterval(ticking);
  }, [endsAt]);

  const onLeave = useEffectEvent(() => {
    if (endsAt === null) return;
    turnOff()
      .catch(() => {})
      .then(deleteRecordings);
    onLeft();
  });
  useEffect(() => {
    const blur = navigation.addListener('blur', () => onLeave());
    const appState = AppState.addEventListener('change', (nowIn) => {
      if (nowIn === 'background') onLeave();
    });
    return () => {
      blur();
      appState.remove();
    };
  }, [navigation]);

  useEffect(() => {
    // Also what is left after the app was closed in the middle of one.
    void deleteRecordings();
    return () => void deleteRecordings();
  }, []);

  return { isRecording: endsAt !== null, secondsLeft, start, stop };
}
