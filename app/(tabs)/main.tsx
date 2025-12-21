import React, {useState} from 'react';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import AntDesign from '@expo/vector-icons/AntDesign';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Image, Pressable, StyleProp, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {useRouter} from 'expo-router';

interface ThreeDButtonProps {
  title: string;
  children?: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>
}


export const ThreeDButton = ({ children, title, onPress, style }: ThreeDButtonProps) => {
  const [isPressed, setIsPressed] = useState(false);

  return (
    <Pressable
      onPressIn={() => setIsPressed(true)}
      onPressOut={() => setIsPressed(false)}
      onPress={onPress}
      style={[
        style,
    {  marginTop: 20}     
  ]}
    >
       {/* 1. SHADOW LAYER (The Bottom) */}
       <View style={{ 
          position: 'absolute',
          width: '100%', 
          height: '100%', 
          borderRadius: 15,
          borderWidth: 0.5,
          backgroundColor: '#21c5e2ff', 
          transform: [{ translateY: 6 }, {translateX: 3}] 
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
          transform: [{ translateY: isPressed ? 6 : 0 }, {translateX: isPressed ? 3 : 0}],
          flexDirection: 'row-reverse', 
          gap: 7,
       }}>
        <LinearGradient
          colors={['rgba(255, 255, 255, 0.36)', 'transparent']}
          style={styles.shine}
        />
          <Text style={{ fontSize: 20, fontFamily: 'KGBrokenVesselsSketch'}}>{title}</Text>
          {children}
       </View>
    </Pressable>
  );
};

export default function Main() {

  const router = useRouter();

    return (
        <View style={styles.container}>
            <Image source={require("../../assets/images/background.png")} style={styles.focuslogo} />
            <Text style={styles.text}>Study Methods</Text>
            <View style={styles.buttoncontainer}>
             
            <ThreeDButton title="Active Recall" style={{width: 250, height: 60}} onPress={() => router.push('/activeRecall')}>
                <MaterialCommunityIcons name="brain" size={24} color="black" />
            </ThreeDButton>
            
            <ThreeDButton title="Pomodoro" style={{width: 250, height: 60}}>
                <AntDesign name="field-time" size={24} color="black" />
            </ThreeDButton>

            <ThreeDButton title="Space Repetition" style={{width: 250, height: 60}}>
                <MaterialIcons name="event-repeat" size={24} color="black" />
            </ThreeDButton>

            <ThreeDButton title="Study with AI" style={{width: 250, height: 60}}>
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
      textAlign: 'center',
        fontSize: 62,
        resizeMode: 'contain',
        fontFamily: 'KGBrokenVesselsSketch',
        color: 'rgba(54, 54, 54, 1)',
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
    shine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '60%',
  },
  focuslogo: {
    position: 'absolute',
    width: "100%",
    height: "100%",
    opacity: 0.1,
    },
});