import { use, useEffect, useState } from "react";

export function usePomodoro(){
        const [status, SetStatus] = useState('setup');
        const [timeLeft, setTimeLeft] = useState<number | null>();
        const [chosenLength] = useState(25);
        const [points, setPoints] = useState<number>(0)

        useEffect(() => {
            if (timeLeft === 0){
                const pointsToAdd = chosenLength === 25? + 1 : + 2;
                const newTotalPoints = points + pointsToAdd;
                if (newTotalPoints === 4){
                    setTimeLeft(Math.floor(30 * 60 * 1000))
                    setPoints(0)
                } else {
                    return
                }
            }
            
            if (status === 'session' || status === 'break'){
                if (status === 'session' && timeLeft === 0){
                    SetStatus('break')
                    setTimeLeft(chosenLength === 25? Math.floor(5 * 60 * 1000) : Math.floor(10 * 60 * 1000))
                } else if (status === 'break' && timeLeft === 0){
                    SetStatus('session')
                    setTimeLeft(Math.floor(chosenLength * 60 * 1000))
                }
            }

            const intervalId = setInterval(() => {
            if (timeLeft === null || timeLeft === undefined) return;
            const difference = timeLeft - new Date().getTime();
            if (difference <= 0){
                setTimeLeft(0)
                clearInterval(intervalId);
            } else {
                setTimeLeft(PrevTime => (PrevTime ?? 0) - 1000)
            }
        }, 1000);

        return () => clearInterval(intervalId);
        
        }, [timeLeft])
        
        
    };