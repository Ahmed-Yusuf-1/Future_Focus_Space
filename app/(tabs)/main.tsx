import React, {useState} from 'react';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import AntDesign from '@expo/vector-icons/AntDesign';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { View, Text, StyleSheet, Image, Pressable, StyleProp, ViewStyle, FlexStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {useRouter} from 'expo-router';
import {auth} from '../../firebase/firebaseConfig';
import FontAwesome6 from '@expo/vector-icons/FontAwesome6';
import * as SplashScreen from 'expo-splash-screen';

interface ThreeDButtonProps {
  title: string;
  subtitle?: string;
  justify?: FlexStyle['justifyContent']
  children?: React.ReactNode;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>
  borderRadius: number,
  paddingLeft?: number
}

SplashScreen.preventAutoHideAsync();

export const ThreeDButton = ({ children, title, subtitle, onPress, style, borderRadius, justify, paddingLeft }: ThreeDButtonProps) => {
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
          transform: [{ translateY: 5}, {translateX: 4}] 
       }} />
       
       {/* 2. FACE LAYER (The Top) */}
       <View style={{ 
          position: 'absolute',
          width: '100%', 
          height: '100%', 
          borderRadius: borderRadius,
          backgroundColor: '#76dceeff',
          borderWidth: 0.5,
          justifyContent: justify ? justify : 'center',
          alignItems: 'center',
          transform: [{ translateY: isPressed ? 5 : 0 }, {translateX: isPressed ? 4 : 0}],
          flexDirection: 'row-reverse', 
          gap: 7,
          paddingLeft: paddingLeft ? paddingLeft : 0,
       }}>
        <LinearGradient
          colors={['rgba(255, 255, 255, 0.36)', 'transparent']}
          style={styles.shine}
        />
          <View style={{ alignItems: 'flex-start', gap: 2}}>
            <Text style={{ fontSize: 19, color: '#313030ff'}}>{title}</Text>
            {subtitle && <Text style={{ fontSize: 12, color: '#313030ff'}}>{subtitle}</Text>}
          </View>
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

  const [appIsReady, setAppIsReady] = useState(false);

  React.useEffect(() => {
    async function prepare() {
      try {
        // Pre-load fonts, make any API calls you need to do here
        await Promise.all([
          MaterialIcons.font,
          AntDesign.font,
          MaterialCommunityIcons.font,
          FontAwesome6.font,
        ].map(font => font));
      } catch (e) {
        console.warn(e);
      } finally {
        setAppIsReady(true);
      }
    }

    prepare();
  }, []);

  const onLayoutRootView = React.useCallback(async () => {
    if (appIsReady) {
      await SplashScreen.hideAsync();
    }
  }, [appIsReady]);

  if (!appIsReady) {
    return null;
  }

    return (
        <View style={styles.container}>
            <Image source={require("../../assets/images/background2.jpg")} style={styles.focuslogo} />
            <LinearGradient
                colors={[ '#b4e2e4ad', '#aae6e9', '#93e5f3d0', '#74ddf0ea', '#40a7b9b4', ]}
                style={[styles.headerCard, {justifyContent: 'flex-start'}]}>
            <View style={{justifyContent: 'flex-start', alignItems: 'center', marginTop: 20, gap: 20}}>
                <FontAwesome6 name="graduation-cap" size={40} color="#3f3f3f" />
              {user ? (
              
                creationTime === lastSigninTime ? (
                  <View style={{justifyContent: 'flex-start', alignItems: 'center', gap: 8}}>
                    <Text style={{fontSize: 20}}>Welcome to Focus Space</Text>
                    <Text style={styles.text}>{user}</Text>
                  </View>
                  
                ) : (
                  <View style={{justifyContent: 'flex-start', alignItems: 'center', gap: 8}}>
                    <Text style={{fontSize: 20}}>Welcome Back</Text>
                    <Text style={styles.text}>{user}</Text>
                  </View>
                )
              ) : (
                <Text style={styles.text}>Welcome Back</Text>
              )}

              <Text style={{fontSize: 20 }}>
                Choose Your Study Method
              </Text>
            </View>
            </LinearGradient>
            
            <View style={styles.buttoncontainer}>
              <Text style={{fontSize: 30, fontWeight: 'bold'}}>Study Methods</Text>
            <ThreeDButton title="Active Recall" 
            style={{width: "90%", height: "13%"}} 
            onPress={() => router.push('/activeRecall')} 
            borderRadius={20} subtitle='Test Your knowledge by Recalling Information' 
            justify='flex-end'
            paddingLeft={20}
            >
                <MaterialCommunityIcons name="brain" size={35} color="#313030ff"style={{backgroundColor: '#ffffff67', padding: 7, borderRadius: 10}} />
            </ThreeDButton>
            
            <ThreeDButton title="Pomodoro" 
            style={{width: "90%", height: "13%"}} 
            borderRadius={20} 
            onPress={() => router.push('/pomodoro')} 
            subtitle='Stay Focused with Timed Study Sessions'
            justify='flex-end'
            paddingLeft={20}>
                <AntDesign name="field-time" size={35} color="#313030ff" style={{backgroundColor: '#ffffff67', padding: 7, borderRadius: 10}}/>
            </ThreeDButton>

            <ThreeDButton title="Spaced Repetition" 
            style={{width: "90%", height: "13%"}} 
            borderRadius={20} 
            subtitle="Review Materials at Optimal Intervals"
            justify='flex-end'
            paddingLeft={20}>
                <MaterialIcons name="event-repeat" size={35} color="#313030ff" style={{backgroundColor: '#ffffff67', padding: 7, borderRadius: 10}}/>
            </ThreeDButton>

            <ThreeDButton title="Deep Work" 
            style={{width: "90%", height: "13%"}} 
            borderRadius={20} subtitle='focus without distraction'
            justify='flex-end'
            paddingLeft={20}>
                <MaterialIcons name="speaker-notes" size={35} color="#313030ff" style={{backgroundColor: '#ffffff67', padding: 7, borderRadius: 10}}/>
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
        gap: 45
    },
    text: {
        fontSize: 35,
        resizeMode: 'contain',
        color: 'rgb(65, 65, 65)',
        width: '100%',
        textAlign: 'left',
        fontFamily: 'ArchivoBlack-Regular'
    },
    buttoncontainer: {
        gap: 15,
        alignItems: 'flex-start',
        width: '100%',
        marginLeft: 40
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
    borderRadius: 50
  },
  focuslogo: {
    position: 'absolute',
    width: "100%",
    height: "100%",
    opacity: 0.05,
    },
    headerCard: {
      width: '100%',
      height: '30%',
      borderWidth: .2,
      padding: 25,
      justifyContent: 'flex-end',
      borderBottomLeftRadius: 30,
      borderBottomRightRadius: 30,
      borderTopLeftRadius: 0,
      borderTopRightRadius: 0,
    },
});