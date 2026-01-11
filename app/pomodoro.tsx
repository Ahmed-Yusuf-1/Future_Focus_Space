import {View, Text, StyleSheet, Image, ScrollView} from 'react-native'
import { LinearGradient } from 'expo-linear-gradient';
import { useState, useEffect } from 'react';
import { ThreeDButton } from './(tabs)/main';
import Entypo from '@expo/vector-icons/Entypo';
import LottieView from 'lottie-react-native'


export default function Pomodoro(){
    const [step, setStep] = useState(0);
    const [chosenLength, setChosenLength] = useState(25);
    const [targetDate, setTargetDate] = useState<number | null>(null)
    const [timeLeft, setTimeLeft] = useState<number>(0);
    //Change value from 1 to chosenlength later
    const totalDurationInput = chosenLength * 60 * 1000;
    const progress = 1- (timeLeft / totalDurationInput);

    const minutesLeft = Math.floor(timeLeft / 60 / 1000);
    const secondsLeft = Math.floor((timeLeft / 1000) % 60);

    const formattedMinutes = minutesLeft.toString().padStart(2, "0");
    const formattedSeconds = secondsLeft.toString().padStart(2, "0");

    const [breakTime, setBreakTime] = useState<number>(5);
    const [breakTimeLeft, setBreakTimeLeft] = useState<number>(0);
    const [breakTarget, setBreakTarget] = useState<number | null>(null);
    const breakminutesLeft = Math.floor(breakTimeLeft / 60 / 1000);
    const breaksecondsLeft = Math.floor((breakTimeLeft / 1000) % 60);
    const formattedbreakMinutes = breakminutesLeft.toString().padStart(2, "0");
    const formattedbreakSeconds = breaksecondsLeft.toString().padStart(2, "0");

    const handleStart = () => {
        setStep(1)
        //Change 2 values below from 1 to chosenLength later
        setTimeLeft(((chosenLength * 60) - 1) * 1000)
        setTargetDate(new Date().getTime() + (chosenLength * 60 * 1000))
        setBreakTime(chosenLength === 25? 5 : 10)
        //change value from .5 to breakTime later
        setBreakTimeLeft(((breakTime * 60) - 1) * 1000)
        setBreakTarget(new Date().getTime() + (breakTime * 60 * 1000))
    };

    useEffect(() => {

        if (targetDate != null){
            const intervalId = setInterval(() => {
            const difference = targetDate - new Date().getTime();
            if (difference <= 0){
                setTimeLeft(0)
                clearInterval(intervalId);
                //change value from .5 to breaktime later
                setBreakTarget(new Date().getTime() + (breakTime * 60 * 1000))
            } else {
                setTimeLeft(targetDate - new Date().getTime())
            }
        }, 1000);

        return () => clearInterval(intervalId);

        }
        
    }, [targetDate]);

    useEffect(() => {
        if (breakTarget != null){
            const intervalId = setInterval(() => {
            const difference = breakTarget - new Date().getTime();
            if (difference <= 0){
                setBreakTimeLeft(0)
                setTargetDate(new Date().getTime() + (1 * 60 * 1000))
                clearInterval(intervalId);
            } else {
                setBreakTimeLeft(breakTarget - new Date().getTime())
            }
        }, 1000);
                }
    }, [timeLeft === 0])


    return(
        <View style={{ flex: 1, backgroundColor: 'white', alignItems: 'center', justifyContent: 'center'}}>
            <Image source={require("../assets/images/pomodoro.jpg")} style={styles.focuslogo} />

            <LinearGradient
                colors={[ 'transparent', '#b4e2e483', '#93e5f36b', '#84deeebd', '#40a7b981']}
            style={[styles.headerCard, {marginBottom: 70}]}>

                    <Text style={{fontSize: 20, fontWeight: 'bold'}}>Pomodoro</Text>
                </LinearGradient>
               

            <View style={styles.container}>
            {step === 0 && (
                <View style={styles.contentContainer}>
                     <Text style={{fontSize: 120, marginBottom: 20, fontFamily: 'digital-7.regular'}}>{chosenLength}:00</Text>
                    <LinearGradient 
                        colors={['#122529ff', '#092d36ff']}
                        style={[styles.infoCard, {height: '30%'}]}>
    
                            <ScrollView showsVerticalScrollIndicator>
                                <Text style={styles.cardTitle}>What is the Pomodoro Technique</Text>
                                <Text style={styles.cardBody}>
                                <Text style={{textDecorationLine: 'underline', color: 'cyan', fontSize: 25}}>Make it simple:</Text> the Pomodoro Technique is a productivity method that breaks your day into 25-minute focus sessions called
                                 "Pomodoros" separated by 5-minute breaks or 50-minute with 10-minute breaks. To succeed, you must deconstruct large, intimidating projects into small, specific
                                  steps that fit into a single session, or bundle several minor tasks together into one block to avoid wasting time.
                                   This cycle of intense focus followed by mandatory rest prevents mental fatigue, stops procrastination, and turns a
                                    mountain of work into a series of easily achievable goals.
                            </Text>
                            </ScrollView>
                    </LinearGradient>
                    <View style={styles.settingsRow}>
                                        <ThreeDButton 
                                            title="25 Minutes"
                                            onPress={() => setChosenLength(25)}
                                            style={{width: "45%", height: 50}} 
                                            borderRadius={15}
                                        />
                                        <ThreeDButton 
                                            title="50 Minutes"
                                            onPress={() => setChosenLength(50)}
                                            style={{width: "45%", height: 50}} 
                                            borderRadius={15}
                                        />
                    </View>
                    <View style={{flexDirection: 'row',alignItems: 'center'}}>
                        <ThreeDButton title="Start" onPress={handleStart} borderRadius={15} style={{width: '50%', height:50}}>
                            <Entypo name="time-slot" size={22} color="black" />
                        </ThreeDButton>
                    </View>
                </View>
            )}

            {step === 1 && (
                
                <View style={[styles.contentContainer, {gap: 10,}]}>
                    {timeLeft === 0 ? (
                        <View style={{gap: 10, alignItems: 'center'}}>
                            <Text style={{fontSize: 30}}>Break Time</Text>
                            <Text>{formattedbreakMinutes}:{formattedbreakSeconds}</Text>
                        <LottieView
                        source={require('../assets/animations/Funny Work Break.json')}
                            autoPlay
                            loop
                            style={{ width: 400, height: 450 }}
                            />
                            </View>
                    ) : (
                        <View style={{gap: 10, alignItems: 'center'}}>
                            <Text style={{fontSize: 150, fontFamily: 'digital-7.regular', color: '#313131'}}>{formattedMinutes}:{formattedSeconds}</Text>
                            <LottieView
                        source={require('../assets/animations/Tree.json')}
                        progress={progress}
                        style={{ width: 500, height: 480 }}
                        />
                        </View>
                        
                    )}
                    
                </View>
            )}


            </View>
            
        </View>
    )
};

const styles = StyleSheet.create({
    container:{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center'
    },

    focuslogo: {
    position: 'absolute',
    width: "100%",
    height: "100%",
    opacity: .02,
    },

    headerCard: {
      width: '100%',
      height: '8%',
      borderWidth: .2,
      padding: 10,
      justifyContent: 'flex-end',
      borderBottomLeftRadius: 30,
      borderBottomRightRadius: 30,
      borderTopLeftRadius: 0,
      borderTopRightRadius: 0,
      alignItems: 'center'
    },
    contentContainer: {
        flex: 1,
        justifyContent: 'flex-start',
        alignItems: 'center',
        width: '100%',
        gap: 25
    },
    infoCard: {
        width: '95%',
        height: '25%', 
        borderRadius: 25,
        padding: 20,
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
        elevation: 8,
    },
    cardTitle: {
        fontFamily: 'KGBrokenVesselsSketch',
        fontSize: 24,
        color: 'white',
        marginBottom: 10,
        textDecorationLine: 'underline',
    },
    cardBody: {
        fontFamily: 'KGBrokenVesselsSketch',
        fontSize: 20,
        color: '#ffffffff',
        lineHeight: 25,
    },
    settingsRow: {
        flexDirection: 'row',
        justifyContent: 'center',
        width: '90%',
        alignItems: 'center',
        gap: 30
    },
});