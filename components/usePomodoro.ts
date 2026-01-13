import { use, useEffect, useState } from "react";

export function usePomodoro(){
        const [status, SetStatus] = useState('setup');
        const [timeLeft, setTimeLeft] = useState();
        const [chosenLength] = useState(25);
        const [points, setPoints] = useState<number>(0)

        useEffect(() => {
            if (status === 'session' || status === 'break'){
                if (status === 'session' && timeLeft === 0){
                    SetStatus('break')
                }
            }
        }, [])
        
    };