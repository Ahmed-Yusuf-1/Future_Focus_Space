import React, {useState} from 'react';
import {Text, View, Image, StyleSheet, TextInput} from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { ThreeDButton } from './(tabs)/main';

export default function ActiveRecall(){
    const [prompt, setPrompt] = useState('');
    const [step, setStep] = useState(0);
    const [error, setError] = useState('');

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
        {error? <Text style={{color: 'darkred'}}>{error}</Text> : null}
        {step === 0 && (
            <TextInput
        style={styles.input}
            placeholder='Enter topic here'
            value={prompt}
            onChangeText={setPrompt}
        />
        ) }
        {step === 0 && (
        <ThreeDButton title='Generate' style={{width: 130, height: 35}} onPress={handleGenerate}>
        </ThreeDButton>
        )
        }
        
        <View style={{ gap: 40, alignItems: 'center'}}>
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
            <Text style={styles.text}>{prompt}</Text>
        )}
        {step === 2 && (
            <Text>What is Javascript? </Text>
        )}
        {step === 2 && (
            <TextInput
                style={styles.input}
                placeholder='Input answer here'
            />
        )}
        {step === 2 && (
            <ThreeDButton title='Submit' style={{width: 130, height: 35}} >
        </ThreeDButton>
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
    width: "70%",
    color: 'black',
    borderWidth: .3,
    textAlign: 'center'
    },
    text: {
        textAlign: 'center',
        textDecorationLine: 'underline',
        fontSize: 40,
        resizeMode: 'contain',
        fontFamily: 'SanMarinoBeach-2OOLW',
        color: 'rgba(41, 154, 173, 1)',
    },
})