import React, {useState, useRef, useEffect} from 'react';
import {Text, View, Image, StyleSheet, TextInput, Touchable, TouchableOpacity, ScrollView, Animated, Easing} from 'react-native';
import { ThreeDButton } from './(tabs)/main';
import Ionicons from '@expo/vector-icons/Ionicons';
import { PieChart } from "react-native-gifted-charts";

export default function ActiveRecall(){
    const [overallScore, setOverallScore] = useState(100)
    const [prompt, setPrompt] = useState('');
    const [step, setStep] = useState(0);
    const [error, setError] = useState('');
    const [answer, setAnswer] = useState('');
    const [answerlist, setAnswerList] = useState<string[]>([])
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
    const [question, setQuestion] = useState(["What is Javascript", "What is === used for?"]);
    const [secondsLeft, setSecondsLeft] = useState(1);
    const [finalScores, setFinalScores] = useState({
        quizScore: 0,
        aiScore: 0,
        weaknesses: [] as string[]
    });
    const [pieData, setPieData] = useState([
    {value: 80, color: 'rgba(41, 154, 173, 1)', text: 'Quiz'},
    {value: 70, color: '#3BE9DE', text: 'Clarity'},
    {value: 90, color: '#8F80F3', text: 'Keywords'},
    {value: 60, color: '#FF7F97', text: 'Detail'},
]);
    const [weaknesses, setWeaknesses] = useState<string[]>([]);

    const dot1 = useRef(new Animated.Value(0)).current;
    const dot2 = useRef(new Animated.Value(0)).current;
    const dot3 = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        let intervalId: any;

        if (step === 4 && secondsLeft > 0){
            intervalId = setInterval(() => {
        setSecondsLeft((prev) => prev -1);
    }, 1000);
        }else if (secondsLeft === 0){
    clearInterval(intervalId)
  }

  return () => clearInterval(intervalId);

    },[secondsLeft, step]);
    
    useEffect(() => {
  // 1. Create a variable to hold the animation instance
  let activeAnimation: Animated.CompositeAnimation;

  if (step === 4) {
    const createBouncyAnimation = (value: Animated.Value) => {
      return Animated.sequence([
        Animated.timing(value, {
          toValue: -15,
          duration: 400,
          useNativeDriver: true,
        }),
        Animated.timing(value, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
        }),
      ]);
    };

    // 2. Assign the loop to your variable
    activeAnimation = Animated.loop(
      Animated.stagger(150, [
        createBouncyAnimation(dot1),
        createBouncyAnimation(dot2),
        createBouncyAnimation(dot3),
      ])
    );

    // 3. Start it
    activeAnimation.start();
  }

  // 4. The Cleanup: This stops the dots from bouncing if the user leaves step 4
  return () => {
    if (activeAnimation) {
      activeAnimation.stop();
    }
  };
}, [step]);
    const handleGenerate = () =>{
        if (prompt != null && prompt.length > 0){
            setPrompt(prompt)
            setStep(step + 1)
            setError('')
        } else {
            setError("Please Enter Topic")
        }
    };
    const handlerestart = () =>{
        setPrompt('')
        setStep(0)
        setError('')
        setSecondsLeft(1)
    };

    const handlenext= () =>{
        setStep(step + 1)
    };

    const handlequestion = () => {
        if(answer != null && answer.length > 0){
        setAnswerList(prev => [...prev, answer]);

        setAnswer('')
        if(currentQuestionIndex < question.length - 1){
            setCurrentQuestionIndex(currentQuestionIndex + 1 )
            
        } else {
            setStep(3)
        }
    }
        else {
            setError("Please Enter Answer")
        }
    }
    const renderDot = (color: string) => {
    return (
        <View
            style={{
                height: 10,
                width: 10,
                borderRadius: 5,
                backgroundColor: color,
                marginRight: 10,
            }}
        />
    );
};

const renderLegendComponent = () => {
    return (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', marginTop: 20, gap: 15 }}>
            {pieData.map((item, index) => (
                <View key={index} style={{ flexDirection: 'row', alignItems: 'center' }}>
                    {renderDot(item.color)}
                    <Text style={{ color: 'black' }}>
                        {item.text}: {item.value}%
                    </Text>
                </View>
            ))}
        </View>
    );
};
    
    return(
    <View style={styles.container}>
        
        {step === 0 && (
            <View style={styles.step0container}>
            <View style={styles.boardview}>
                <View style={styles.board}>
                    <ScrollView>
                        <Text style={{fontFamily: 'KGBrokenVesselsSketch', fontSize: 25, textDecorationLine: 'underline', color: 'rgba(41, 154, 173, 1)'}}>
                   What is Active Recall?
                </Text>
                <Text style={{fontFamily: 'KGBrokenVesselsSketch', fontSize: 25}}>
                    Most students study by input: reading, highlighting, or watching videos. Active recall flips the script to output.
                </Text>
                <Text style={{fontFamily: 'KGBrokenVesselsSketch', fontSize: 25}}>Instead of trying to put information into your brain, you are practicing the act of pulling information out of your brain. This "retrieval effort" creates stronger neural pathways, making the information much harder to forget.
                </Text>
                    </ScrollView>
                </View>
            </View>

            
            <View style={styles.contain}>

            
            {error? <Text style={{color: 'darkred'}}>{error}</Text> : null}
            <TextInput
        style={styles.input}
            placeholder='Enter topic here'
            value={prompt}
            onChangeText={setPrompt}
        />

        <ThreeDButton title='Generate' style={{width: 130, height: 35}} onPress={handleGenerate}>
        </ThreeDButton>
            </View>

            </View>
        )}
        




        {step === 1 && (
            <View style={styles.step0container} >
                
                <View style={styles.boardview}>
                    <Text style={{ fontFamily: 'KGBrokenVesselsSketch', fontSize: 25, textDecorationLine: 'underline', color: 'rgba(41, 154, 173, 1)'}}>Summary for {prompt}</Text>
                    <View  style={styles.board}>
                        
                        <ScrollView>
                        <Text style={{fontFamily: 'KGBrokenVesselsSketch', fontSize: 25}}>   at TypeScriptParserMixin.parseMaybeAssignAllowIn (C:\Users\ahned\Documents\GitHub\Future_Focus_Space\node_modules\@babel\parser\lib\index.js:10804:17)
        at TypeScriptParserts (C:\Users\ahn@babel\parser\lib\index.js:9857:18)
    ERROR  SyntaxError: C:\Users\ahned\Documents\GitHub\Future_Focus_Space\app\activeRecall.tsx: Unexpected token, expected "," (44:8)</Text>
    </ScrollView>
                    </View>
                    
                </View>
                <View style={{flexDirection: 'row', gap: 50, height: "50%"}}>
                    <ThreeDButton title='Restart' style={{width: 150, height: 40}} onPress={handlerestart}>
            </ThreeDButton>
                <ThreeDButton title='Next' style={{width: 150, height: 40}} onPress={handlenext}>
            </ThreeDButton>
                </View>

            </View>

            
        )}

        {step === 2 && (
    <View style={styles.quizContainer}>
        
        <Text style={styles.text}>Quiz</Text>
        <Text style={{ fontSize: 20, fontWeight: 'bold'}}>Question: {question[currentQuestionIndex]}</Text> 
        <View style={styles.inputcontainer}><TextInput value={answer} onChangeText={setAnswer} style={styles.input} placeholder='Answer here' /></View>
        {error? <Text style={{color: 'darkred'}}>{error}</Text> : null }
        <ThreeDButton title='Submit' onPress={handlequestion} style={{width: 100, height: 30}} />
    </View>
)}

{step === 3 && (
        <View style={styles.step0container}>
            <View style={styles.boardview}>
                <View style={styles.board}>
                    <ScrollView>
                    <Text style={{fontFamily: 'KGBrokenVesselsSketch', fontSize: 20}}>Now Try to explain PROMPT out loud, in your own words, just like you're teaching someone that is new to PROMPT.</Text>
                    <Text style={{fontFamily: 'KGBrokenVesselsSketch', fontSize: 20, textDecorationLine: 'underline'}}>There will be an AI listening to what you say, to see if your explaination is correct</Text>
                    <Text style={{fontFamily: 'KGBrokenVesselsSketch', fontSize: 20}}>Make the explanation at least 1 minute long</Text>
                    <Text style={{fontFamily: 'KGBrokenVesselsSketch', fontSize: 20, color: 'rgba(41, 154, 173, 1)'}}>Press The Start Button to Begin</Text>
                    </ScrollView>
                </View>

            </View>
            <View style={{ height: "50%"}}>
                <ThreeDButton title='Start' style={{width: 130, height: 40}} onPress={handlenext} >
                <Ionicons name="chatbubble-ellipses-outline" size={24} color="black" />
                 </ThreeDButton>
            </View>
        </View>
    )}

    {step === 4 && (
        <View style={{gap: 70}}>

            <View style={{ alignItems:'center'}}>
                <Text style={[styles.movingdots, {fontSize: 100}]}>{secondsLeft}</Text>
            </View>

            <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 15 }}>
    <Text style={styles.movingdots}>Explain</Text>
    <Animated.Text style={[styles.movingdots, { transform: [{ translateY: dot1 }] }]}>.</Animated.Text>
    <Animated.Text style={[styles.movingdots, { transform: [{ translateY: dot2 }] }]}>.</Animated.Text>
    <Animated.Text style={[styles.movingdots, { transform: [{ translateY: dot3 }] }]}>.</Animated.Text>
  </View>
  <View style={{alignItems: 'center'}}>
    {secondsLeft > 0 && (<ThreeDButton title='Done' style={{width: 110, height:30, opacity: 0}}/>)}
    {secondsLeft === 0 && (<ThreeDButton title='Done' style={{width: 110, height:30, opacity: 1}} onPress={handlenext}/>)}
  </View>

        </View>
        
  
)}

    {step === 5 && (
    <View style={{flex: 1,  backgroundColor: 'white', alignItems:'center',
        justifyContent: 'center',
        gap:30}}>
        <Text style={{fontWeight: 'bold', fontSize: 30}}>Performance Analysis</Text>
        
        <View style={{ 
            alignItems: 'center', 
            
        }}>
            <PieChart
    data={pieData}
    donut
    showGradient
    sectionAutoFocus
    radius={125}
    innerRadius={80}
    innerCircleColor={'white'}
    innerCircleBorderColor={'black'}
    innerCircleBorderWidth={.5}
    
    centerLabelComponent={() => {
        return (
            <View style={{justifyContent: 'center', alignItems: 'center'}}>
                <Text style={{fontSize: 22, fontWeight: 'bold',}}>
                    {overallScore}%
                </Text>
                <Text style={{fontSize: 14, color: 'black',  fontWeight: 'bold'}}>Overall Score</Text>
            </View>
        );
    }}
/>
{renderLegendComponent()}
        </View>

        <View style={[styles.board, { marginTop: 20, width: '90%', height: '20%' }]}>
            <ScrollView>
            <Text style={{fontFamily: 'KGBrokenVesselsSketch', fontSize: 18, color: 'darkred', textDecorationLine: 'underline'}}>
                Areas to Improve: adfadsgasdfasdfaagggggggggggggggggggggggggggggggggggggggggggggdfaagggggggggggggggggggggggggggggggggggggggggggggdfaagggggggggggggggggggggggggggggggggggggggggggggdfaagggggggggggggggggggggggggggggggggggggggggggggdfaagggggggggggggggggggggggggggggggggggggggggggggdfaagggggggggggggggggggggggggggggggggggggggggggggdfaagggggggggggggggggggggggggggggggggggggggggggggdfaaggggggggggggggggggggggggggggggggggggggggggggg
            </Text>
            </ScrollView>
            {/* We will map the weaknesses state here once we start the logic step */}
            {answerlist.length === 0 && (
                <Text style={{fontFamily: 'KGBrokenVesselsSketch'}}>No data yet</Text>
            )}
        </View>

        <View style={{marginTop: 30}}>
            <ThreeDButton title='Finish' style={{width: 150, height: 40}} onPress={handlerestart} />
        </View>
    </View>
)}
        
    </View>
    );
}

const styles = StyleSheet.create({
    container:{
        flex: 1,
        justifyContent: 'center',
    },
    focuslogo: {
    position: 'absolute',
    width: "100%",
    height: "100%",
    opacity: 0.1,
    },
    input: {
    backgroundColor: "white",
    borderRadius: 9,
    width: "100%",
    color: 'black',
    borderWidth: .3,
    textAlign: 'center'
    },
    text: {
        textAlign: 'center',
        textDecorationLine: 'underline',
        fontSize: 30,
        resizeMode: 'contain',
        width: '100%',
        fontFamily: 'KGBrokenVesselsSketch',
        color: 'rgba(41, 154, 173, 1)',
        
    },
    contain:{
        width: '50%',
        height: '50%',
        gap: 15,
        alignItems: 'center',

    },

    step0container:{
        alignItems:'center',
        justifyContent: 'center',
        gap:50,
        marginTop: 100

    },
    boardview:{
        height: '30%',
        width: '95%',
        alignItems: 'center'

    },

    board:{
        borderWidth: 7,
        borderColor: '#5a5755ff',
        borderRadius: 8,
        padding: 10,
        backgroundColor: 'white',
    },
    quizContainer:{
        alignItems: 'center',
        gap: 20,
    },
    inputcontainer:{
        width: "60%"
    },
    movingdots: {
        fontFamily: 'KGBrokenVesselsSketch',
        fontSize: 50,
        color:'rgba(41, 154, 173, 1)'
    }
})