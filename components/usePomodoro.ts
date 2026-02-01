import { useEffect, useState } from "react";

export function usePomodoro() {
    const [status, setStatus] = useState('setup');
    const [timeLeft, setTimeLeft] = useState<number | null>(null);
    const [chosenLength, setChosenLength] = useState(25);
    const [points, setPoints] = useState(0);
    const [isPaused, setIsPaused] = useState(false);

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
        togglePause
    };
}