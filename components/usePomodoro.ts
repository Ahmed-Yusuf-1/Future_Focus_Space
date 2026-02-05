import { useEffect, useState, useRef, useCallback } from "react";
import AsyncStorage from '@react-native-async-storage/async-storage';

const TIMER_STATE_KEY = 'pomodoroTimerState';

interface TimerState {
    status: string;
    timeLeft: number | null;
    chosenLength: number;
    points: number;
    isPaused: boolean;
    lastUpdated: number; // Timestamp when state was last saved
}

export function usePomodoro() {
    const [status, setStatus] = useState('setup');
    const [timeLeft, setTimeLeft] = useState<number | null>(null);
    const [chosenLength, setChosenLength] = useState(25);
    const [points, setPoints] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const [isRestored, setIsRestored] = useState(false);
    const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Restore timer state on mount
    useEffect(() => {
        const restoreTimerState = async () => {
            try {
                const savedState = await AsyncStorage.getItem(TIMER_STATE_KEY);
                if (savedState) {
                    const state: TimerState = JSON.parse(savedState);
                    
                    // Only restore if there was an active session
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
            } catch (e) {
                console.error("Error restoring timer state:", e);
            }
            setIsRestored(true);
        };
        
        restoreTimerState();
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
        if (timeLeft === 0) {
            if (status === 'session') {
                const pointsToAdd = chosenLength === 25 ? 1 : 2;
                const newTotalPoints = points + pointsToAdd;

                if (newTotalPoints >= 4) {
                    setPoints(0);
                    setTimeLeft(30 * 60 * 1000);
                    setStatus('break'); 
                } else {
                    setPoints(newTotalPoints);
                    setTimeLeft((chosenLength === 25 ? 5 : 10) * 60 * 1000);
                    setStatus('break');
                }
            } else if (status === 'break') {
                setStatus('session');
                setTimeLeft(chosenLength * 60 * 1000);
            }
        }
    }, [timeLeft, status, points, chosenLength]);

    useEffect(() => {
        if ((status === 'session' || status === 'break') && !isPaused) {
            const intervalId = setInterval(() => {
                setTimeLeft(prevTime => {
                    if (prevTime === null || prevTime <= 0) return 0;
                    return prevTime - 1000;
                });
            }, 1000);

            return () => clearInterval(intervalId);
        }
    }, [status, isPaused]);

    const startTimer = () => {
        setStatus('session');
        setTimeLeft(chosenLength * 60 * 1000);
        setIsPaused(false);
    };

    const pauseTimer = () => {
        setIsPaused(true);
    };

    const resumeTimer = () => {
        setIsPaused(false);
    };

    const togglePause = () => {
        setIsPaused(prev => !prev);
    };

    const resetTimer = async () => {
        setStatus('setup');
        setTimeLeft(null);
        setPoints(0);
        setIsPaused(false);
        await AsyncStorage.removeItem(TIMER_STATE_KEY);
    };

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
        setPoints
    };
}