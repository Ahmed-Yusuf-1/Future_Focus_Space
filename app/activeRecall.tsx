import React, {useState} from 'react';
import {Text, View, Image, StyleSheet, TextInput} from 'react-native';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { ThreeDButton } from './(tabs)/main';

export default function ActiveRecall(){
    const [prompt, setPrompt] = useState('');
    const [flip, setFlip] = useState<Boolean>(false);
    const [error, setError] = useState('');

    const handleGenerate = () =>{
        if (prompt != null && prompt.length > 0){
            setPrompt(prompt)
            setFlip(true)
            setError('')
        } else {
            setError("Please Enter Topic")
        }
    }
    const handlerestart = () =>{
        setPrompt('')
        setFlip(false)
        setError('')
    }
    return(
    <View style={styles.container}>
        <Image source={require("../assets/images/background.png")} style={styles.focuslogo} />
        {error? <Text style={{color: 'darkred'}}>{error}</Text> : null}
        {!flip && (
            <TextInput
        style={styles.input}
            placeholder='Enter topic here'
            value={prompt}
            onChangeText={setPrompt}
        />
        ) }
        {!flip && (
        <ThreeDButton title='Generate' style={{width: 130, height: 35}} onPress={handleGenerate}>
        </ThreeDButton>
        )
        }
        
        <View style={{ gap: 40, alignItems: 'center'}}>
        {flip && (
            <Text style={styles.text}>{prompt}</Text>
        )}
        {flip && (
            <Text style={{textAlign: 'center', fontSize: 20}}>   at TypeScriptParserMixin.parseMaybeAssignAllowIn (C:\Users\ahned\Documents\GitHub\Future_Focus_Space\node_modules\@babel\parser\lib\index.js:10804:17)
    at TypeScriptParserts (C:\Users\ahn@babel\parser\lib\index.js:9857:18)
 ERROR  SyntaxError: C:\Users\ahned\Documents\GitHub\Future_Focus_Space\app\activeRecall.tsx: Unexpected token, expected "," (44:8)</Text>
        )}
        <View style={{flexDirection: 'row', gap: 50}}>
            {flip && (
            <ThreeDButton title='Restart' style={{width: 150, height: 40}} onPress={handlerestart}>
        </ThreeDButton>
        )}
        {flip && (
            <ThreeDButton title='Next' style={{width: 150, height: 40}} >
        </ThreeDButton>
        )}
        </View>
        </View>
        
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