import React, {useState} from 'react';
import {Text, View, Image, StyleSheet, TextInput, Touchable, TouchableOpacity, ScrollView} from 'react-native';
import FontAwesome from '@expo/vector-icons/FontAwesome';
import { ThreeDButton } from './(tabs)/main';

export default function ActiveRecall(){
    const [prompt, setPrompt] = useState('');
    const [step, setStep] = useState(0);
    const [error, setError] = useState('');
    const [answer, setAnswer] = useState([]);
    const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0)
    const [question, setQuestion] = useState(["What is Javascript", "What is === used for?"]);

    const handleGenerate = () =>{
        if (prompt != null && prompt.length > 0){
            setPrompt(prompt)
            setStep(1)
            setError('')
        } else {
            setError("Please Enter Topic")
        }
    };
    const handlerestart = () =>{
        setPrompt('')
        setStep(0)
        setError('')
    };

    const handlenext= () =>{
        setStep(2)
    };

    const handlequestion = () => {
        if(currentQuestionIndex < question.length - 1){
            setCurrentQuestionIndex(currentQuestionIndex + 1 )
        } else {
            setStep(3)
        }
    }
    return(
    <View style={styles.container}>
        <Image source={require("../assets/images/background.png")} style={styles.focuslogo} />
        {step === 0 && (
            <View style={styles.step0container}>
            <View style={styles.boardview}>
                <View style={styles.board}>
                    <ScrollView>
                        <Text style={{fontFamily: 'KGBrokenVesselsSketch', fontSize: 25, textDecorationLine: 'underline'}}>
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

            
            <View style={styles.quizContainer}>

            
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
            <View style={{gap: 30, justifyContent: 'center', alignItems: 'center'}}>
                <View style={{gap: 35, justifyContent: 'center', alignItems: 'center', height: '50%'}}>
                    <View  style={styles.board2}>
                        <ScrollView>
                        <Text style={{fontFamily: 'KGBrokenVesselsSketch', fontSize: 25}}>   at TypeScriptParserMixin.parseMaybeAssignAllowIn (C:\Users\ahned\Documents\GitHub\Future_Focus_Space\node_modules\@babel\parser\lib\index.js:10804:17)
        at TypeScriptParserts (C:\Users\ahn@babel\parser\lib\index.js:9857:18)
    ERROR  SyntaxError: C:\Users\ahned\Documents\GitHub\Future_Focus_Space\app\activeRecall.tsx: Unexpected token, expected "," (44:8)</Text>
    </ScrollView>
                    </View>
                    
                </View>
                <View style={{flexDirection: 'row', gap: 60, justifyContent: 'center'}}>
                    <ThreeDButton title='Restart' style={{width: 150, height: 40}} onPress={handlerestart}>
            </ThreeDButton>
                <ThreeDButton title='Next' style={{width: 150, height: 40}} onPress={handlenext}>
            </ThreeDButton>
                </View>

            </View>

            
        )}
            

            

        {step === 2 && (
    <View style={styles.quizContainer}>
        <Text style={styles.text}>{prompt}</Text>
        <Text style={{ fontSize: 20}}>Question: {question[currentQuestionIndex]}</Text> 
        <TextInput style={styles.input} placeholder='Answer here' />
        <ThreeDButton title='Submit' onPress={handlequestion} style={{width: 100, height: 30}} />
    </View>
)}

{step === 3 && (
        <View>
            
        </View>
    )}
        
    </View>
    );
}

const styles = StyleSheet.create({
    container:{
        flex: 1,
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
        color: 'rgba(0, 0, 0, 1)',
    },
    quizContainer:{
        width: '50%',
        height: '50%',
        gap: 15,

    },

    step0container:{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 50

    },
    boardview:{
        height: '20%',
        aspectRatio: 2,

    },

    board:{
        borderWidth: 7,
        borderColor: '#5a5755ff',
        borderRadius: 8,
        padding: 15,
        backgroundColor: 'white',
    },
    boar:{
        flex: 1,
        aspectRatio: 1.4,
        borderWidth: 7,
        borderColor: '#5a5755ff',
        borderRadius: 8,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 15,
        backgroundColor: 'white',
    }
})