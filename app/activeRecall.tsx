import React, {useState} from 'react';
import {Text, View, Image, StyleSheet, TextInput} from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { ThreeDButton } from './(tabs)/main';

export default function ActiveRecall(){
    const [prompt, setPrompt] = useState('');
    const [step, setStep] = useState(0);
    const [error, setError] = useState('');
    const [question, setQuestion] = useState(["what is Javascript", "what is === used for?"]);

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
    return(
    <View style={styles.container}>
        <Image source={require("../assets/images/background.png")} style={styles.focuslogo} />
        
        {step === 0 && (
            <View style={styles.quizContainer}>
            <Text style={styles.text}>Topic</Text>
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
            
        )}
        

        
        <View style={{ gap: 40, alignItems: 'center', width:'100%'}}>
        {step === 1 && (
            <Text style={styles.text}>{prompt}</Text>
        )}
        {step === 1 && (
            <Text style={{textAlign: 'center', fontSize: 20}}>   at TypeScriptParserMixin.parseMaybeAssignAllowIn (C:\Users\ahned\Documents\GitHub\Future_Focus_Space\node_modules\@babel\parser\lib\index.js:10804:17)
    at TypeScriptParserts (C:\Users\ahn@babel\parser\lib\index.js:9857:18)
 ERROR  SyntaxError: C:\Users\ahned\Documents\GitHub\Future_Focus_Space\app\activeRecall.tsx: Unexpected token, expected "," (44:8)</Text>
        )}
        <View style={{flexDirection: 'row', gap: 50}}>
            {step === 1 && (
            <ThreeDButton title='Restart' style={{width: 150, height: 40}} onPress={handlerestart}>
        </ThreeDButton>
        )}
        {step === 1 && (
            <ThreeDButton title='Next' style={{width: 150, height: 40}} onPress={handlenext}>
        </ThreeDButton>
        )}
        </View>
        </View>
        {step === 2 && (
    <View style={styles.quizContainer}>
        <Text style={styles.text}>{prompt}</Text>
        <Text>{question[0]}</Text> 
        <TextInput style={styles.input} placeholder='Input answer here' />
        <ThreeDButton title='Submit' onPress={() => setStep(3)} style={{width: 100, height: 30}} />
    </View>
)}
        
    </View>
    );
}

const styles = StyleSheet.create({
    container:{
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        gap: 20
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
        fontSize: 40,
        resizeMode: 'contain',
        width: '100%',
        fontFamily: 'SanMarinoBeach-2OOLW',
        color: 'rgba(0, 0, 0, 1)',
    },
    quizContainer:{
        justifyContent: 'center',
        alignItems: 'center',
        gap: 15,
        width: "50%",
        height: "50%"  

    }
})