import React, {useState} from 'react';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import AntDesign from '@expo/vector-icons/AntDesign';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Image, Pressable } from 'react-native';

const ThreeDButton = ({ children , title }: { title: string; children?: React.ReactNode }) => {
  const [isPressed, setIsPressed] = useState(false);

  return (
    <Pressable
      onPressIn={() => setIsPressed(true)}
      onPressOut={() => setIsPressed(false)}
      style={{ height: 60, width: 250, marginTop: 20 }}
    >
       {/* 1. SHADOW LAYER (The Bottom) */}
       <View style={{ 
          position: 'absolute',
          width: '100%', 
          height: '100%', 
          borderRadius: 15,
          borderWidth: 0.5,
          backgroundColor: '#44cae2ff', 
          transform: [{ translateY: 7 }, {translateX: 2}] 
       }} />
       
       {/* 2. FACE LAYER (The Top) */}
       <View style={{ 
          position: 'absolute',
          width: '100%', 
          height: '100%', 
          borderRadius: 15,
          backgroundColor: '#76dceeff',
          borderWidth: 0.5,
          justifyContent: 'center',
          alignItems: 'center',
          transform: [{ translateY: isPressed ? 7 : 0 }, {translateX: isPressed ? 2 : 0}],
          flexDirection: 'row-reverse', 
          gap: 7
       }}>
          <Text style={{ fontSize: 18, fontWeight: 'bold' }}>{title}</Text>
          {children}
       </View>
    </Pressable>
  );
};

export default function Main() {

    return (
        <View style={styles.container}>
            <Text style={styles.text}>Study Methods</Text>
            <View style={styles.buttoncontainer}>
             
            <ThreeDButton title="Active Recall">
                <MaterialCommunityIcons name="brain" size={24} color="black" />
            </ThreeDButton>
            
            <ThreeDButton title="Pomodoro">
                <AntDesign name="field-time" size={24} color="black" />
            </ThreeDButton>

            <ThreeDButton title="Space Repetition">
                <MaterialIcons name="event-repeat" size={24} color="black" />
            </ThreeDButton>

            <ThreeDButton title="Chat with AI">
                <MaterialIcons name="speaker-notes" size={24} color="black" />
            </ThreeDButton>

            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#fff',
        gap: 70
    },
    text: {
        fontSize: 30,
        fontWeight: 'bold',
    },
    buttoncontainer: {
        gap: 30
    },
    buttontext: {
        fontSize: 20,

    },
    button: {
        flexDirection: 'row',
        backgroundColor: '#76dceeff',
        borderWidth: 0.5,
        borderRadius: 10,
        borderColor: 'black',
        alignItems: 'center',
        justifyContent: 'center',
        width: 200,
        height: 45,
        gap: 10,
    },
    buttoncontain: {
    }
});