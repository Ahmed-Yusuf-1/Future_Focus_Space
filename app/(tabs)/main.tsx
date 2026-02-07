import React, {useState} from 'react';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import AntDesign from '@expo/vector-icons/AntDesign';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { View, Text, StyleSheet, Image, Pressable, StyleProp, ViewStyle, FlexStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {useRouter} from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {auth} from '../../firebase/firebaseConfig';
import FontAwesome6 from '@expo/vector-icons/FontAwesome6';
import * as SplashScreen from 'expo-splash-screen';
import { usePushNotifications } from '../../components/usePushNotifications';

interface BarColor {
  cyanColor: string[];
  whiteColor: string[];
  testColor: string[];
  infoColor: string[];
}

export const barColor: BarColor = {
  cyanColor: [ '#b4e2e4ad', '#aae6e9', '#93e5f3d0', '#5ccfe4b4', '#40a7b9b4',],
  whiteColor: ['#EBF4F5', '#DEE9F0', '#D0DDEB', '#C3D2E5', '#B5C6E0'],
  testColor: ['#ADFDA2', '#86F3B6', '#5FE8CB', '#38DEDF', '#11D3F3'],
  infoColor: ['#DEE9F0', '#D0DDEB',  '#C3D2E5']
};

// Props interface for the 3D button component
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

// Prevent splash screen from auto-hiding
SplashScreen.preventAutoHideAsync();

/**
 * A reusable 3D-styled button component with press animation
 * Creates a visual depth effect using shadow and face layers
 */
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
       {/* Shadow layer - creates the 3D depth effect */}
       <View style={{ 
          position: 'absolute',
          width: '100%', 
          height: '100%', 
          borderRadius: borderRadius,
          borderWidth: 0.5,
          backgroundColor: '#B5C6E0', 
          transform: [{ translateY: 4}, {translateX: 3}] 
       }} />
       
       {/* Face layer - the visible button surface that moves on press */}
       <View style={{ 
          position: 'absolute',
          width: '100%', 
          height: '100%', 
          borderRadius: borderRadius,
          backgroundColor: '#D0DDEB',
          borderWidth: 0.5,
          justifyContent: justify ? justify : 'center',
          alignItems: 'center',
          transform: [{ translateY: isPressed ? 4 : 0 }, {translateX: isPressed ? 3 : 0}],
          flexDirection: 'row-reverse', 
          gap: 7,
          paddingLeft: paddingLeft ? paddingLeft : 0,
       }}>
        {/* Gradient shine effect on button */}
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

/**
 * Main screen component displaying study method options
 */
export default function Main() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  
  // Get current user info from Firebase auth
  const user = auth.currentUser?.displayName?.split(" ")[0]
  const creationTime = auth.currentUser?.metadata?.creationTime;
  const lastSigninTime = auth.currentUser?.metadata?.lastSignInTime;

  const [appIsReady, setAppIsReady] = useState(false);

  // Preload fonts and resources before showing the app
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
        // Hide splash screen once app is ready
        await SplashScreen.hideAsync();
      }
    }

    prepare();
  }, []);

  // Show nothing while loading resources
  if (!appIsReady) {
    return null;
  }

    return (
        <View style={styles.container}>
            {/* Background image with low opacity */}
            <Image source={require("../../assets/images/background2.jpg")} style={styles.focuslogo} />
            
            {/* Header card with gradient and welcome message */}
            <LinearGradient
                colors={barColor.whiteColor as unknown as readonly [string, string, ...string[]]}
                style={[styles.headerCard, {justifyContent: 'flex-start'}]}>
            <View style={{justifyContent: 'flex-start', alignItems: 'center', marginTop: 20, gap: 20}}>
                <FontAwesome6 name="graduation-cap" size={40} color="#3f3f3f" />
              {/* Display different welcome messages based on user state */}
              {user ? (
                // Check if this is user's first login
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
            
            {/* Study method buttons container */}
            <View style={styles.buttoncontainer}>
              <Text style={{fontSize: 30, fontWeight: 'bold'}}>Study Methods</Text>
              
            {/* Active Recall button */}
            <ThreeDButton title="Active Recall" 
            style={{width: "90%", height: "13%"}} 
            onPress={() => router.push('/activeRecall')} 
            borderRadius={20} subtitle='Test Your knowledge by Recalling Information' 
            justify='flex-end'
            paddingLeft={20}
            >
                <MaterialCommunityIcons name="brain" size={35} color="#313030ff"style={{backgroundColor: '#ffffff67', padding: 7, borderRadius: 10}} />
            </ThreeDButton>
            
            {/* Pomodoro technique button */}
            <ThreeDButton title="Pomodoro" 
            style={{width: "90%", height: "13%"}} 
            borderRadius={20} 
            onPress={() => router.push('/pomodoro')} 
            subtitle='Stay Focused with Timed Study Sessions'
            justify='flex-end'
            paddingLeft={20}>
                <AntDesign name="field-time" size={35} color="#313030ff" style={{backgroundColor: '#ffffff67', padding: 7, borderRadius: 10}}/>
            </ThreeDButton>

            {/* Spaced Repetition button */}
            <ThreeDButton title="Spaced Repetition" 
            style={{width: "90%", height: "13%"}} 
            borderRadius={20} 
            subtitle="Review Materials at Optimal Intervals"
            justify='flex-end'
            paddingLeft={20}>
                <MaterialIcons name="event-repeat" size={35} color="#313030ff" style={{backgroundColor: '#ffffff67', padding: 7, borderRadius: 10}}/>
            </ThreeDButton>

            {/* Deep Work button */}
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