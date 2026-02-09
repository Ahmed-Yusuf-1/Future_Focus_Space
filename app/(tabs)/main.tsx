import React, {useState} from 'react';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import AntDesign from '@expo/vector-icons/AntDesign';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { View, Text, StyleSheet, Image, Pressable, StyleProp, ViewStyle, FlexStyle, StatusBar } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {useRouter} from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {auth} from '../../firebase/firebaseConfig';
import FontAwesome6 from '@expo/vector-icons/FontAwesome6';
import * as SplashScreen from 'expo-splash-screen';

// --- 1. NEW ORGANIC PALETTE ---
// Extracted from your React "Organic Home" code
export const organicTheme = {
  dark: '#2C3E50',       // Charcoal (Text/Buttons)
  lightGreen: '#D4E2D4', // Active Recall Card
  beige: '#E8DCC4',      // Pomodoro Card
  bone: '#F2F0E9',       // Background Light
  white: '#FFFFFF',
  // The gradient requested: A subtle shift from Bone to Beige
  backgroundGradient: ['#F2F0E9', '#E8DCC4'] as const, 
};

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
            <LinearGradient
                colors={organicTheme.backgroundGradient}
                style={styles.container}>

                  <StatusBar barStyle="dark-content" />

                  <View style={styles.headerSection}>
        
                  
            <View style={styles.tagContainer}>
              {/* Display different welcome messages based on user state */}
              {user ? (
                // Check if this is user's first login
                creationTime === lastSigninTime ? (
                  <View style={{flexDirection: 'row'}}>
                    <Text style={styles.tagText}>Welcome to Focus Space</Text>
                    <Text style={[styles.tagText, {textDecorationLine: 'underline'}]}> {user}</Text>
                  </View>
                  
                ) : (
                  <View style={{flexDirection: 'row'}}>
                    <Text style={styles.tagText}>Welcome Back</Text>
                    <Text style={[styles.tagText, {textDecorationLine: 'underline'}]}> {user}</Text>
                  </View>
                )
              ) : (
                <Text style={styles.tagText}>Welcome Back</Text>
              )}

              

            </View>

            <View style={{gap: 10}}>
            <Text style={styles.heroTitleItalic}>
                Let your <Text style={styles.heroTitleNormal}>mind bloom.</Text>
            </Text>
            <Text style={styles.heroSubtitle}>
                Cultivate knowledge through natural rhythms. Active recall, spaced repetition, and focused flow states harmonized with your brain's organic pace.
            </Text>
        </View>
            </View>
            
            
            {/* Study method buttons container */}
            <View style={styles.buttoncontainer}>
              <Text style={styles.sectionTitle}>Methods</Text>
              
            {/* Active Recall button */}
            <ThreeDButton title="Active Recall" 
            style={{width: "100%", height: 100}} 
            onPress={() => router.push('/activeRecall')} 
            borderRadius={30} subtitle='Strengthen neural pathways by speaking your mind.' 
            justify='space-between'
            paddingLeft={25}
            >
                <View style={{backgroundColor: '#F2F0E9', padding: 10, borderRadius: 15}}>
                <MaterialCommunityIcons name="brain" size={24} color={organicTheme.dark} />
             </View>
            </ThreeDButton>
            
            <ThreeDButton 
            title="Pomodoro Flow" 
            style={{width: "100%", height: 100}} 
            borderRadius={30} 
            onPress={() => router.push('/pomodoro')} 
            subtitle='Sync focused sessions with friends. 25/5 rhythm.'
            justify='space-between'
            paddingLeft={25}
        >
             <View style={{backgroundColor: '#F2F0E9', padding: 10, borderRadius: 15}}>
                <AntDesign name="clock-circle" size={24} color={organicTheme.dark} />
             </View>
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
            </LinearGradient>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1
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
    headerSection: {
    paddingHorizontal: 24,
    marginTop: 20,
    marginBottom: 30,
  },
  tagContainer: {
    borderWidth: 1,
    borderColor: 'rgba(44, 62, 80, 0.2)', // #2C3E50 with opacity
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 50,
    marginBottom: 16,
  },
  tagText: {
    fontSize: 11,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    color: organicTheme.dark,
    fontWeight: '600',
  },

  heroTitleItalic: {
    fontSize: 48,
    fontStyle: 'italic',
    color: organicTheme.dark,
    lineHeight: 52,
  },
  heroTitleNormal: {
    fontStyle: 'normal',
    fontWeight: '400',
  },
  heroSubtitle: {
    fontSize: 17,
    color: organicTheme.dark,
    opacity: 0.7,
    lineHeight: 22,
    marginTop: 8,
  },
  sectionTitle: {
    fontSize: 20,
    fontStyle: 'italic',
    color: organicTheme.dark,
    opacity: 0.8,
    marginLeft: 8,
    marginBottom: 5,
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