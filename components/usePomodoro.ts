import { useEffect, useState } from "react";

export function usePomodoro() {
    const [status, setStatus] = useState('setup');
    const [timeLeft, setTimeLeft] = useState<number | null>(null);
    const [chosenLength, setChosenLength] = useState(25);
    const [points, setPoints] = useState(0);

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
        if (status === 'session' || status === 'break') {
            const intervalId = setInterval(() => {
                setTimeLeft(prevTime => {
                    if (prevTime === null || prevTime <= 0) return 0;
                    return prevTime - 1000;
                });
            }, 1000);

            return () => clearInterval(intervalId);
        }
    }, [status]);

    const startTimer = () => {
        setStatus('session');
        setTimeLeft(chosenLength * 60 * 1000);
    };

    return { 
        status, 
        timeLeft, 
        points,
        chosenLength, 
        setChosenLength, 
        startTimer,
        setTimeLeft
    };
}