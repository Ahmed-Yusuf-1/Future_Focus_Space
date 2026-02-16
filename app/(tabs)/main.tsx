import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, StatusBar, ScrollView, DimensionValue } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {useRouter} from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {auth} from '../../firebase/firebaseConfig';
import FontAwesome6 from '@expo/vector-icons/FontAwesome6';
import * as SplashScreen from 'expo-splash-screen';
import { MaterialCommunityIcons, AntDesign, MaterialIcons, Feather } from '@expo/vector-icons';
import { useFonts, PlayfairDisplay_400Regular, PlayfairDisplay_400Regular_Italic } from '@expo-google-fonts/playfair-display';
import { Lato_400Regular } from '@expo-google-fonts/lato';


// --- 1. NEW ORGANIC PALETTE ---
// Extracted from your React "Organic Home" code
export const organicTheme = {
  dark: '#2C3E50',       // Charcoal (Text/Icons)
  green: '#D4E2D4',      // Active Recall Card
  beige: '#E8DCC4',      // Pomodoro Card
  blue: '#D0E1E8',       // Spaced Repetition Card (New Soft Blue)
  charcoal: '#34495E',   // Deep Work Card (Darker)
  bone: '#F2F0E9',       // Background Light
  white: '#FFFFFF',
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
interface OrganicCardProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  color: string;
  textColor?: string;
  onPress: () => void;
  height?: number;
  width?: string | number;
  paddingVertical?: number;
  paddingHorizontal?: number;
  borderRadius?: number;
  fontSize?: number;
  showArrow?: boolean;
}

// Prevent splash screen from auto-hiding
SplashScreen.preventAutoHideAsync();

/**
 * A reusable 3D-styled button component with press animation
 * Creates a visual depth effect using shadow and face layers
 */


// Utility to darken a hex color for the 3D shadow layer
const darkenColor = (hex: string, amount: number = 0.15): string => {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.max(0, (num >> 16) - Math.round(255 * amount));
  const g = Math.max(0, ((num >> 8) & 0x00FF) - Math.round(255 * amount));
  const b = Math.max(0, (num & 0x0000FF) - Math.round(255 * amount));
  return `#${(r << 16 | g << 8 | b).toString(16).padStart(6, '0')}`;
};

const DEPTH = 3.5;

export const OrganicCard = ({ title, subtitle, icon, color, textColor = organicTheme.dark, onPress, height, width, paddingVertical, paddingHorizontal, borderRadius, fontSize, showArrow = true }: OrganicCardProps) => {
  const resolvedRadius = borderRadius ?? 40;
  const shadowColor = darkenColor(color, 0.15);

  return (
    <View style={{
      width: (width ?? '100%') as DimensionValue,
      height: height ? height + DEPTH : undefined,
      borderRadius: resolvedRadius,
    }}>
      {/* Shadow layer pinned to bottom-right */}
      <View style={{
        position: 'absolute',
        bottom: 0,
        right: 0,
        left: DEPTH,
        top: DEPTH,
        backgroundColor: shadowColor,
        borderRadius: resolvedRadius,
      }} />
      <Pressable 
        onPress={onPress}
        style={({ pressed }) => [
          styles.cardContainer, 
          { 
            backgroundColor: color, 
            height: height,
            width: '100%',
            borderRadius: resolvedRadius,
            ...(paddingVertical !== undefined && { paddingVertical }),
            ...(paddingHorizontal !== undefined && { paddingHorizontal }),
            ...(!showArrow && { padding: 10 }),
            transform: [
              { translateY: pressed ? DEPTH : 0 },
              { translateX: pressed ? DEPTH : -2.5 },
            ],
          }
        ]}
      >
        <View style={[
          styles.cardContent, 
          !icon && !showArrow ? { justifyContent: 'center', alignItems: 'center' } : undefined,
          !showArrow && icon ? { justifyContent: 'center', alignItems: 'center', padding: 0 } : undefined,
        ]}>
          {/* Inline layout: icon + text side by side (for compact buttons) */}
          {!showArrow && icon ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
              {icon}
              <Text style={[styles.cardTitle, { color: textColor, ...(fontSize !== undefined && { fontSize }) }]}>{title}</Text>
              {subtitle ? <Text style={[styles.cardSubtitle, { color: textColor }]}>{subtitle}</Text> : null}
            </View>
          ) : (
            <>
              {/* Stacked layout: icon/arrow row on top, text below (for tall cards) */}
              {(icon || showArrow) && (
                <View style={styles.cardHeader}>
                  {icon ? (
                    <View style={styles.iconContainer}>
                      {icon}
                    </View>
                  ) : <View />}
                  {showArrow && <Feather name="arrow-up-right" size={20} color={textColor} style={{ opacity: 0.6 }} />}
                </View>
              )}
              <View>
                <Text style={[styles.cardTitle, { color: textColor, ...(fontSize !== undefined && { fontSize }) }]}>{title}</Text>
                {subtitle ? <Text style={[styles.cardSubtitle, { color: textColor }]}>{subtitle}</Text> : null}
              </View>
            </>
          )}
        </View>

        {/* Decorative Background Icon (Optional subtle watermark effect) */}
        <View style={styles.watermarkContainer}>
           {/* We can clone the icon here with a larger size and lower opacity if desired */}
        </View>
      </Pressable>
    </View>
  );
};

/**
 * Main hub screen.
 *
 * Responsibilities:
 * - Greet the authenticated user.
 * - Present available study methods as tappable cards.
 * - Route users into feature pages (Active Recall, Pomodoro).
 */
export default function Main() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  // Load typography used across this screen.
  const [fontsLoaded] = useFonts({
    PlayfairDisplay_400Regular,
    PlayfairDisplay_400Regular_Italic,
    Lato_400Regular,
  });
  
  // Read lightweight user metadata for the welcome banner.
  const user = auth.currentUser?.displayName?.split(" ")[0];
  const creationTime = auth.currentUser?.metadata?.creationTime;
  const lastSigninTime = auth.currentUser?.metadata?.lastSignInTime;

  // Keep splash visible until fonts are ready to avoid layout/font flash.
  useEffect(() => {
    if (fontsLoaded) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded]);

  if (!fontsLoaded) {
    return null; 
  }

    return (
            <LinearGradient
                colors={[organicTheme.bone, '#EAE6DA']}
                style={styles.container}>

                  <StatusBar barStyle="dark-content" />

                  <View style={styles.scrollContent}
                  >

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

            <View style={{justifyContent: 'center', }}>
            <Text style={styles.heroTitle}>
                Let your {'\n'}
                 <Text style={styles.heroTitleItalic}>mind bloom.</Text>
            </Text>
            <Text style={styles.heroSubtitle}>
                Cultivate knowledge through natural rhythms. Active recall, spaced repetition, and focused flow states harmonized with your brain's organic pace.
            </Text>
        </View>
            </View>
            
            
            {/* Study method buttons container */}
            <View style={styles.gridContainer}>
              <Text style={styles.sectionTitle}>Methods</Text>
              
            <OrganicCard 
            title="Active Recall"
            subtitle="Power neural pathways by outputting information."
            color={organicTheme.green}
            height={120}
            onPress={() => router.push('/activeRecall')}
            icon={<MaterialCommunityIcons name="brain" size={25} color={organicTheme.dark} />}
          />

          {/* Card 2: Pomodoro (Beige) */}
          <OrganicCard 
            title="Pomodoro Flow"
            subtitle="Sync focused sessions with friends. 25/5 rhythm."
            color={organicTheme.beige}
            height={120}
            onPress={() => router.push('/pomodoro')}
            icon={<AntDesign name="hourglass" size={20} color={organicTheme.dark} />}
          />

          {/* Row for smaller cards if you want variety, or stack them all */}
          {/* Card 3: Spaced Repetition (Soft Blue) */}
          <OrganicCard 
            title="Spaced Repetition (In progress)"
            subtitle="Optimal review intervals."
            color={organicTheme.blue}
            height={120}
            onPress={() => {}} 
            icon={<MaterialIcons name="repeat" size={20} color={organicTheme.dark} />}
          />

           {/* Card 4: Deep Work (Charcoal - Dark Mode Card) */}
           <OrganicCard 
            title="Deep Work (In progress)"
            subtitle="Focus without distraction."
            color={organicTheme.charcoal}
            height={120}
            textColor={organicTheme.bone} // Light text for dark card
            onPress={() => {}}
            icon={<MaterialIcons name="waves" size={20} color={organicTheme.bone} />}
          />
            </View>
            </View>
            </LinearGradient>
    );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingBottom: 40,
  },
  headerSection: {
    marginTop: 40,
    marginBottom: 40,
  },
  tagContainer: {
    borderWidth: 1,
    borderColor: 'rgba(44, 62, 80, 0.1)',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 50,
    marginBottom: 16,
  },
  tagText: {
    fontSize: 12,
    fontFamily: 'Lato_400Regular',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    color: organicTheme.dark,
  },
  heroTitle: {
    fontSize: 42,
    fontFamily: 'PlayfairDisplay_400Regular', // Normal serif
    color: organicTheme.dark,
    lineHeight: 48,
  },
  heroTitleItalic: {
    fontFamily: 'PlayfairDisplay_400Regular_Italic', // Italic serif for "bloom"
    fontSize: 50
  },
  heroSubtitle: {
    fontSize: 16,
    fontFamily: 'Lato_400Regular',
    color: organicTheme.dark,
    opacity: 0.6,
    marginTop: 12,
    lineHeight: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    color: organicTheme.dark,
    opacity: 0.8,
    marginBottom: 15,
    marginLeft: 5,
  },
  gridContainer: {
    gap: 16,
  },
  // --- Card Styles ---
  cardContainer: {
    width: '100%',
    borderRadius: 40, // High border radius for that "organic" pebble shape
    padding: 24,
    overflow: 'hidden',
    position: 'relative',
  },
  cardContent: {
    flex: 1,
    justifyContent: 'center',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  iconContainer: {
    backgroundColor: 'rgba(255,255,255,0.5)', // Semi-transparent white backing
    padding: 12,
    borderRadius: 20,
  },
  shine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: '60%',
    borderRadius: 50
  },
  cardTitle: {
    fontSize: 20,
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    marginBottom: 4,
  },
  cardSubtitle: {
    fontSize: 14,
    fontFamily: 'Lato_400Regular',
    opacity: 0.7,
  },
  watermarkContainer: {
    position: 'absolute',
    bottom: -20,
    right: -20,
    opacity: 0.05,
    transform: [{ rotate: '-15deg' }]
  }
});

