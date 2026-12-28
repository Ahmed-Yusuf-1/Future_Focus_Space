import { createAudioPlayer, type AudioPlayer } from 'expo-audio';
import { getSettings } from '../settings';
import { isLongBreak, type Timer } from './clock';
import { willSignal } from './signals';

const SOUNDS = {
  focus: require('../../assets/sounds/session time.mp3'),
  break: require('../../assets/sounds/break time.mp3'),
  longBreak: require('../../assets/sounds/long_break_time.wav'),
};
const players = new Map<keyof typeof SOUNDS, AudioPlayer>();

/** The sound for the beginning of a phase. */
export async function playPhase(timer: Timer): Promise<void> {
  try {
    if (!(await getSettings()).sound) return;
    // Away from the timer a notification says it, with a sound of its own.
    if (await willSignal()) return;
    const name = isLongBreak(timer) ? 'longBreak' : timer.phase;
    let player = players.get(name);
    if (!player) {
      player = createAudioPlayer(SOUNDS[name]);
      players.set(name, player);
    }
    // Back to the beginning after the last time.
    await player.seekTo(0).catch(() => {});
    player.play();
  } catch (error) {
    console.warn('Could not play the sound', error);
  }
}
