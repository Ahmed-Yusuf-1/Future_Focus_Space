import React, {useState} from 'react';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import AntDesign from '@expo/vector-icons/AntDesign';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { View, Text, StyleSheet, Image, Pressable, StyleProp, ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {useRouter} from 'expo-router';
import {auth} from '../../firebase/firebaseConfig';

interface ThreeDButtonProps {
  title: string;
  children?: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>
  borderRadius: number
}


export const ThreeDButton = ({ children, title, onPress, style, borderRadius }: ThreeDButtonProps) => {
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
          borderRadius: borderRadius,
          borderWidth: 0.5,
          backgroundColor: '#21c5e2ff', 
          transform: [{ translateY: 4 }, {translateX: 3}] 
       }} />
       
       {/* 2. FACE LAYER (The Top) */}
       <View style={{ 
          position: 'absolute',
          width: '100%', 
          height: '100%', 
          borderRadius: borderRadius,
          backgroundColor: '#76dceeff',
          borderWidth: 0.5,
          justifyContent: 'center',
          alignItems: 'center',
          transform: [{ translateY: isPressed ? 4 : 0 }, {translateX: isPressed ? 3 : 0}],
          flexDirection: 'row-reverse', 
          gap: 7,
       }}>
        <LinearGradient
          colors={['rgba(255, 255, 255, 0.36)', 'transparent']}
          style={styles.shine}
        />
          <Text style={{ fontSize: 19, color: '#313030ff'}}>{title}</Text>
          {children}
       </View>
    </Pressable>
  );
};

export default function Main() {

  const router = useRouter();
  const user = auth.currentUser?.displayName?.split(" ")[0]
  const creationTime = auth.currentUser?.metadata?.creationTime;
  const lastSigninTime = auth.currentUser?.metadata?.lastSignInTime;

    return (
        <View style={styles.container}>
            <Image source={require("../../assets/images/background2.jpg")} style={styles.focuslogo} />
            <LinearGradient
                colors={[ 'transparent', '#b4e2e4ad', '#93e5f3b0', '#74ddf0ea', '#40a7b9b4', ]}
                style={styles.headerCard}>
            <View>
              {user ? (
              
                creationTime === lastSigninTime ? (
                  <Text style={styles.text}>Welcome to Focus Space {user}</Text>
                ) : (
                  <Text style={styles.text}>Welcome Back {user}</Text>
                )
              ) : (
                <Text style={styles.text}>Welcome Back</Text>
              )}

              <Text style={{marginTop: 8, fontSize: 20, fontWeight: 'bold' }}>
                Choose Your Study Method
              </Text>
            </View>
            </LinearGradient>
            
            <View style={styles.buttoncontainer}>
             
            <ThreeDButton title="Active Recall" style={{width: 250, height: 60}} onPress={() => router.push('/activeRecall')} borderRadius={20}>
                <MaterialCommunityIcons name="brain" size={24} color="#313030ff" />
            </ThreeDButton>
            
            <ThreeDButton title="Pomodoro" style={{width: 250, height: 60}} borderRadius={20} onPress={() => router.push('/pomodoro')}>
                <AntDesign name="field-time" size={24} color="#313030ff" />
            </ThreeDButton>

            <ThreeDButton title="Spaced Repetition" style={{width: 250, height: 60}} borderRadius={20}>
                <MaterialIcons name="event-repeat" size={24} color="#313030ff" />
            </ThreeDButton>

            <ThreeDButton title="Study with AI" style={{width: 250, height: 60}} borderRadius={20}>
                <MaterialIcons name="speaker-notes" size={24} color="#313030ff" />
            </ThreeDButton>

            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'flex-start',
        alignItems: 'center',
        backgroundColor: '#fff',
        gap: 70
    },
    text: {
        fontSize: 35,
        resizeMode: 'contain',
        color: '#3a3a3aff',
        width: '100%',
        textAlign: 'left',
        fontFamily: 'ArchivoBlack-Regular'
    },
    buttoncontainer: {
        gap: 30,
        alignItems: 'center',
        width: '100%'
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
    opacity: 0.05,
    },
    headerCard: {
      width: '100%',
      height: '27%',
      borderWidth: .2,
      padding: 25,
      justifyContent: 'flex-end',
      borderBottomLeftRadius: 30,
      borderBottomRightRadius: 30,
      borderTopLeftRadius: 0,
      borderTopRightRadius: 0,
    },
});