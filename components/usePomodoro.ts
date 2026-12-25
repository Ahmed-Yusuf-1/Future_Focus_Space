import { useEffect, useState, useRef, useCallback } from "react";
import { AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useAudioPlayer } from 'expo-audio';
import * as Notifications from 'expo-notifications';
import { getNotificationsEnabled, getSoundEffectsEnabled, scheduleNotificationIfEnabled } from './notificationSettings';
import { getAutoStartBreakEnabled, getAutoStartSessionEnabled } from './autoStartSettings';
import { getDefaultPomodoroDuration } from './pomodoroSettings';

const TIMER_STATE_KEY = 'pomodoroTimerState';
const SESSION_CONNECTION_KEYS = ['activeSessionId', 'userRole', 'pauseTimeStamp'];
export const POMODORO_TOTAL_MINUTES_KEY = 'pomodoroTotalMinutes';

// Global flag that lives in memory only - gets cleared when app is killed
// This is used to distinguish between:
// 1. Navigation within app (flag exists) → restore session
// 2. App killed and reopened (flag doesn't exist) → clear session
let appSessionActive = false;

const sessionTime = require('../assets/sounds/session time.mp3');
const breakTime =  require('../assets/sounds/break time.mp3');
const longBreakTime  =  require('../assets/sounds/long_break_time.wav');
const POMODORO_COMPLETE_SOUND_FILE = 'long_break_time.wav';
const POMODORO_COMPLETE_CHANNEL_ID = 'pomodoro-complete';
const POMODORO_COMPLETE_SILENT_CHANNEL_ID = 'pomodoro-complete-silent';

// Export a function to check if this is a fresh app start (for use in other components)
export function isAppSessionActive(): boolean {
    return appSessionActive;
}

interface TimerState {
    status: string;
    timeLeft: number | null;
    chosenLength: number;
    points: number;
    isPaused: boolean;
    lastUpdated: number; // Timestamp when state was last saved
}

export function usePomodoro() {
    const sessionTimeplay = useAudioPlayer(sessionTime);
    const breakTimeplay = useAudioPlayer(breakTime);
    const longBreakTimeplay = useAudioPlayer(longBreakTime);
    const [status, setStatus] = useState('setup');
    const [timeLeft, setTimeLeft] = useState<number | null>(null);
    const [chosenLength, setChosenLength] = useState(25);
    const [points, setPoints] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const [isAppActive, setIsAppActive] = useState(AppState.currentState === 'active');
    const [isRestored, setIsRestored] = useState(false);
    const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const appStateRef = useRef(AppState.currentState);
    const backgroundedAtRef = useRef<number | null>(null);
    const lastTickAtRef = useRef<number | null>(null);
    const completionNotificationIdRef = useRef<string | null>(null);
    const completionTrackedRef = useRef(false);
    const lastHandledCompletionKeyRef = useRef<string | null>(null);

    const addCompletedSessionMinutes = useCallback(async (minutesToAdd: number) => {
        try {
            const savedMinutes = await AsyncStorage.getItem(POMODORO_TOTAL_MINUTES_KEY);
            const currentTotalMinutes = savedMinutes ? Number(savedMinutes) : 0;
            const nextTotalMinutes = currentTotalMinutes + minutesToAdd;
            await AsyncStorage.setItem(POMODORO_TOTAL_MINUTES_KEY, nextTotalMinutes.toString());
        } catch (e) {
            console.error('Error saving Pomodoro total minutes:', e);
        }
    }, []);

    const playIfSoundEnabled = useCallback(async (player: ReturnType<typeof useAudioPlayer>) => {
        const soundEnabled = await getSoundEffectsEnabled();
        if (!soundEnabled) return;
        // Seek can fail when the player is not fully ready; still attempt playback.
        try {
            player.seekTo(0);
        } catch {
        }
        player.play();
    }, []);

    const transitionSessionToBreak = useCallback(() => {
        const pointsToAdd = chosenLength === 25 ? 1 : 2;
        const newTotalPoints = points + pointsToAdd;

        if (newTotalPoints >= 4) {
            setPoints(0);
            setTimeLeft(30 * 60 * 1000);
            setStatus('break');
            setIsPaused(false);
            playIfSoundEnabled(longBreakTimeplay);
        } else {
            setPoints(newTotalPoints);
            setTimeLeft((chosenLength === 25 ? 5 : 10) * 60 * 1000);
            setStatus('break');
            setIsPaused(false);
            playIfSoundEnabled(breakTimeplay);
        }
    }, [chosenLength, points, playIfSoundEnabled, breakTimeplay, longBreakTimeplay]);

    const transitionBreakToSession = useCallback(() => {
        setStatus('session');
        setIsPaused(false);
        playIfSoundEnabled(sessionTimeplay);
        setTimeLeft(chosenLength * 60 * 1000);
    }, [chosenLength, playIfSoundEnabled, sessionTimeplay]);

    const advanceAfterCompletion = useCallback(() => {
        if (timeLeft !== 0) return;

        if (status === 'session') {
            transitionSessionToBreak();
            return;
        }

        if (status === 'break') {
            transitionBreakToSession();
        }
    }, [timeLeft, status, transitionSessionToBreak, transitionBreakToSession]);

    const cancelCompletionNotification = useCallback(async () => {
        if (completionNotificationIdRef.current) {
            try {
                await Notifications.cancelScheduledNotificationAsync(completionNotificationIdRef.current);
            } catch {
            }
            completionNotificationIdRef.current = null;
        }
    }, []);

    const scheduleCompletionNotification = useCallback(async () => {
        if (status !== 'session' && status !== 'break') return;
        if (isPaused) return;
        if (timeLeft === null || timeLeft <= 0) return;

        const notificationsEnabled = await getNotificationsEnabled();
        if (!notificationsEnabled) {
            await cancelCompletionNotification();
            return;
        }

        const soundEnabled = await getSoundEffectsEnabled();

        const { status: permissionStatus } = await Notifications.getPermissionsAsync();
        if (permissionStatus !== 'granted') return;

        await cancelCompletionNotification();

        const triggerSeconds = Math.max(1, Math.ceil(timeLeft / 1000));
        const title = status === 'session' ? 'Pomodoro session complete' : 'Break complete';
        const body = status === 'session'
            ? 'Your focus session ended. Time for a break.'
            : 'Break is over. Jump back into your next focus session.';

        const notificationId = await scheduleNotificationIfEnabled({
            content: {
                title,
                body,
                sound: soundEnabled ? POMODORO_COMPLETE_SOUND_FILE : false,
                data: { type: 'pomodoro-timer-complete' },
            },
            trigger: {
                type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
                seconds: triggerSeconds,
                repeats: false,
                channelId: soundEnabled ? POMODORO_COMPLETE_CHANNEL_ID : POMODORO_COMPLETE_SILENT_CHANNEL_ID,
            },
        });

        completionNotificationIdRef.current = notificationId;
    }, [status, isPaused, timeLeft, cancelCompletionNotification]);

    useEffect(() => {
        if (AppState.currentState === 'active') {
            cancelCompletionNotification();
        }
    }, [cancelCompletionNotification]);

    useEffect(() => {
        Notifications.setNotificationChannelAsync(POMODORO_COMPLETE_CHANNEL_ID, {
            name: 'Pomodoro Complete',
            importance: Notifications.AndroidImportance.HIGH,
            sound: POMODORO_COMPLETE_SOUND_FILE,
            vibrationPattern: [0, 250, 250, 250],
        });

        Notifications.setNotificationChannelAsync(POMODORO_COMPLETE_SILENT_CHANNEL_ID, {
            name: 'Pomodoro Complete Silent',
            importance: Notifications.AndroidImportance.HIGH,
            sound: null,
            vibrationPattern: [0, 250, 250, 250],
        });
    }, []);

    // Handle session restoration on mount
    useEffect(() => {
        const handleAppStart = async () => {
            try {
                const defaultDuration = await getDefaultPomodoroDuration();
                const savedState = await AsyncStorage.getItem(TIMER_STATE_KEY);
                
                if (savedState) {
                    // Check if this is a fresh app start (killed) or navigation within app
                    if (!appSessionActive) {
                        // App was killed - clear persisted state and start fresh
                        console.log("🔄 App was killed - clearing persisted session.");
                        await AsyncStorage.removeItem(TIMER_STATE_KEY);
                        // Also clear session connection data so pomodoro.tsx doesn't restore stale session
                        await AsyncStorage.multiRemove(SESSION_CONNECTION_KEYS);
                        setChosenLength(defaultDuration);
                        appSessionActive = true; // Mark that app session is now active
                    } else {
                        // Navigation within app - restore the session
                        const state: TimerState = JSON.parse(savedState);
                        
                        if (state.status === 'session' || state.status === 'break') {
                            const elapsed = Date.now() - state.lastUpdated;
                            
                            // Calculate remaining time accounting for time passed while away
                            let adjustedTimeLeft = state.timeLeft;
                            if (adjustedTimeLeft !== null && !state.isPaused) {
                                adjustedTimeLeft = Math.max(0, adjustedTimeLeft - elapsed);
                            }
                            
                            setStatus(state.status);
                            setTimeLeft(adjustedTimeLeft);
                            setChosenLength(state.chosenLength);
                            setPoints(state.points);
                            setIsPaused(state.isPaused);
                            
                            console.log(`⏱️ Timer restored: ${adjustedTimeLeft}ms remaining, elapsed while away: ${elapsed}ms`);
                        }
                    }
                } else {
                    // No saved timer state
                    if (!appSessionActive) {
                        // App was killed - also clear any stale session connection data
                        await AsyncStorage.multiRemove(SESSION_CONNECTION_KEYS);
                    }
                    setChosenLength(defaultDuration);
                    appSessionActive = true;
                }
            } catch (e) {
                console.error("Error handling app start:", e);
                appSessionActive = true;
            }
            setIsRestored(true);
        };
        
        handleAppStart();
    }, []);

    // Save timer state whenever it changes (debounced)
    const saveTimerState = useCallback(async () => {
        // Don't save if in setup mode
        if (status === 'setup') {
            await AsyncStorage.removeItem(TIMER_STATE_KEY);
            return;
        }
        
        const state: TimerState = {
            status,
            timeLeft,
            chosenLength,
            points,
            isPaused,
            lastUpdated: Date.now()
        };
        
        try {
            await AsyncStorage.setItem(TIMER_STATE_KEY, JSON.stringify(state));
        } catch (e) {
            console.error("Error saving timer state:", e);
        }
    }, [status, timeLeft, chosenLength, points, isPaused]);

    // Debounced save - saves every second when timer is running
    useEffect(() => {
        if (!isRestored) return;
        
        // Clear any pending save
        if (saveTimeoutRef.current) {
            clearTimeout(saveTimeoutRef.current);
        }
        
        // Debounce saves to avoid too many writes
        saveTimeoutRef.current = setTimeout(() => {
            saveTimerState();
        }, 500);
        
        return () => {
            if (saveTimeoutRef.current) {
                clearTimeout(saveTimeoutRef.current);
            }
        };
    }, [status, timeLeft, chosenLength, points, isPaused, isRestored, saveTimerState]);

    useEffect(() => {
        if (status !== 'session' || timeLeft !== 0) {
            completionTrackedRef.current = false;
        }

        if (timeLeft !== 0 || (status !== 'session' && status !== 'break')) {
            lastHandledCompletionKeyRef.current = null;
            return;
        }

        const completionKey = `${status}:${points}:${chosenLength}`;
        if (lastHandledCompletionKeyRef.current === completionKey) {
            return;
        }
        lastHandledCompletionKeyRef.current = completionKey;

        if (timeLeft === 0) {
            cancelCompletionNotification();
            let cancelled = false;

            const handleCompletion = async () => {
                if (status === 'session') {
                    if (!completionTrackedRef.current) {
                        completionTrackedRef.current = true;
                        addCompletedSessionMinutes(chosenLength);
                    }

                    const autoStartBreak = await getAutoStartBreakEnabled();
                    if (cancelled) return;

                    if (autoStartBreak) {
                        transitionSessionToBreak();
                    } else {
                        setIsPaused(true);
                    }
                } else if (status === 'break') {
                    const autoStartSession = await getAutoStartSessionEnabled();
                    if (cancelled) return;

                    if (autoStartSession) {
                        transitionBreakToSession();
                    } else {
                        setIsPaused(true);
                    }
                }
            };

            handleCompletion();

            return () => {
                cancelled = true;
            };
        }
    }, [
        timeLeft,
        status,
        points,
        chosenLength,
        cancelCompletionNotification,
        addCompletedSessionMinutes,
        transitionSessionToBreak,
        transitionBreakToSession,
    ]);

    useEffect(() => {
        if ((status === 'session' || status === 'break') && !isPaused && isAppActive) {
            if (lastTickAtRef.current === null) {
                lastTickAtRef.current = Date.now();
            }

            const intervalId = setInterval(() => {
                const now = Date.now();
                const elapsed = lastTickAtRef.current ? now - lastTickAtRef.current : 1000;
                lastTickAtRef.current = now;

                setTimeLeft(prevTime => {
                    if (prevTime === null || prevTime <= 0) return 0;
                    return Math.max(0, prevTime - elapsed);
                });
            }, 1000);

            return () => clearInterval(intervalId);
        }
        lastTickAtRef.current = null;
    }, [status, isPaused, isAppActive]);

    useEffect(() => {
        if (status === 'setup' || isPaused || timeLeft === null || timeLeft <= 0) {
            cancelCompletionNotification();
        }
    }, [status, isPaused, timeLeft, cancelCompletionNotification]);

    useEffect(() => {
        const subscription = AppState.addEventListener('change', async nextAppState => {
            const previousState = appStateRef.current;
            appStateRef.current = nextAppState;
            setIsAppActive(nextAppState === 'active');

            if (previousState === 'active' && nextAppState.match(/inactive|background/)) {
                if ((status === 'session' || status === 'break') && !isPaused && timeLeft !== null && timeLeft > 0) {
                    backgroundedAtRef.current = Date.now();
                }
                await scheduleCompletionNotification();
            }

            if (previousState?.match(/inactive|background/) && nextAppState === 'active') {
                await cancelCompletionNotification();

                if (
                    backgroundedAtRef.current !== null &&
                    (status === 'session' || status === 'break') &&
                    !isPaused &&
                    timeLeft !== null &&
                    timeLeft > 0
                ) {
                    const elapsedInBackground = Date.now() - backgroundedAtRef.current;
                    setTimeLeft(prev => {
                        if (prev === null) return prev;
                        return Math.max(0, prev - elapsedInBackground);
                    });
                }

                backgroundedAtRef.current = null;
                lastTickAtRef.current = Date.now();
            }
        });

        return () => {
            subscription.remove();
        };
    }, [scheduleCompletionNotification, cancelCompletionNotification, status, isPaused, timeLeft]);

    useEffect(() => {
        return () => {
            cancelCompletionNotification();
        };
    }, [cancelCompletionNotification]);

    const startTimer = useCallback((lengthOverride?: number) => {
        const sessionLength = lengthOverride ?? chosenLength;
        if (lengthOverride !== undefined) {
            setChosenLength(lengthOverride);
        }
        completionTrackedRef.current = false;
        lastHandledCompletionKeyRef.current = null;
        void cancelCompletionNotification();
        setStatus('session');
        setTimeLeft(sessionLength * 60 * 1000);
        setIsPaused(false);
    }, [chosenLength, cancelCompletionNotification]);

    const pauseTimer = useCallback(() => {
        setIsPaused(true);
    }, []);

    const resumeTimer = useCallback(() => {
        setIsPaused(false);
    }, []);

    const togglePause = useCallback(() => {
        setIsPaused(prev => !prev);
    }, []);

    const resetTimer = useCallback(async () => {
        completionTrackedRef.current = false;
        lastHandledCompletionKeyRef.current = null;
        await cancelCompletionNotification();
        setStatus('setup');
        setTimeLeft(null);
        setPoints(0);
        setIsPaused(false);
        await AsyncStorage.removeItem(TIMER_STATE_KEY);
    }, [cancelCompletionNotification]);

    return { 
        status, 
        timeLeft, 
        points,
        chosenLength, 
        setChosenLength, 
        startTimer,
        setTimeLeft,
        isPaused,
        pauseTimer,
        resumeTimer,
        togglePause,
        resetTimer,
        setStatus,
        setPoints,
        advanceAfterCompletion,
    };
}