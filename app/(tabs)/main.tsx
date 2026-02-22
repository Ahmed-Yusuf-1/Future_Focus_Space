import React, { useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, StatusBar, DimensionValue } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {useRouter} from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {auth} from '../../firebase/firebaseConfig';
import * as SplashScreen from 'expo-splash-screen';
import { MaterialCommunityIcons, AntDesign, MaterialIcons, Feather } from '@expo/vector-icons';
import { useFonts, PlayfairDisplay_400Regular, PlayfairDisplay_400Regular_Italic } from '@expo-google-fonts/playfair-display';
import { Lato_400Regular } from '@expo-google-fonts/lato';
import { useTheme } from '../../components/ThemeContext';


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


// Props interface for the 3D button component
interface OrganicCardProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  color: string;
  textColor?: string;
  onPress?: () => void;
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

export const OrganicCard = ({ title, subtitle, icon, color, textColor, onPress, height, width, paddingVertical, paddingHorizontal, borderRadius, fontSize, showArrow = true }: OrganicCardProps) => {
  const { colors: themeColors } = useTheme();
  const resolvedTextColor = textColor ?? themeColors.text;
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
              <Text style={[styles.cardTitle, { color: resolvedTextColor, ...(fontSize !== undefined && { fontSize }) }]}>{title}</Text>
              {subtitle ? <Text style={[styles.cardSubtitle, { color: resolvedTextColor }]}>{subtitle}</Text> : null}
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
                  {showArrow && <Feather name="arrow-up-right" size={20} color={resolvedTextColor} style={{ opacity: 0.6 }} />}
                </View>
              )}
              <View>
                <Text style={[styles.cardTitle, { color: resolvedTextColor, ...(fontSize !== undefined && { fontSize }) }]}>{title}</Text>
                {subtitle ? <Text style={[styles.cardSubtitle, { color: resolvedTextColor }]}>{subtitle}</Text> : null}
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
  const { isDark, colors } = useTheme();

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
                colors={[colors.gradientStart, colors.gradientEnd]}
                style={styles.container}>

                  <StatusBar barStyle={colors.statusBar} />

                  <View style={styles.scrollContent}
                  >

                  <View style={styles.headerSection}>
        
                  
            <View style={[styles.tagContainer, { borderColor: colors.tagBorder }]}>
              {/* Display different welcome messages based on user state */}
              {user ? (
                // Check if this is user's first login
                creationTime === lastSigninTime ? (
                  <View style={{flexDirection: 'row'}}>
                    <Text style={[styles.tagText, { color: colors.text }]}>Welcome to Focus Space</Text>
                    <Text style={[styles.tagText, { color: colors.text, textDecorationLine: 'underline'}]}> {user}</Text>
                  </View>
                  
                ) : (
                  <View style={{flexDirection: 'row'}}>
                    <Text style={[styles.tagText, { color: colors.text }]}>Welcome Back</Text>
                    <Text style={[styles.tagText, { color: colors.text, textDecorationLine: 'underline'}]}> {user}</Text>
                  </View>
                )
              ) : (
                <Text style={[styles.tagText, { color: colors.text }]}>Welcome Back</Text>
              )}

              

            </View>

            <View style={{justifyContent: 'center', }}>
            <Text style={[styles.heroTitle, { color: colors.text }]}>
                Unlock your{'\n'}
                 <Text style={styles.heroTitleItalic}>mind's potential.</Text>
            </Text>
            <Text style={[styles.heroSubtitle, { color: colors.text }]}>
                Transform the way you learn by working with your mind, not against it. Discover a space built for deep concentration and effortless skill mastery.
            </Text>
        </View>
            </View>
            
            
            {/* Study method buttons container */}
            <View style={styles.gridContainer}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Methods</Text>
              
            <OrganicCard 
            title="Active Recall"
            subtitle="Strengthen memory through active retrieval."
            color={colors.green}
            height={120}
            onPress={() => router.push('/activeRecall')}
            textColor={colors.text}
            icon={<MaterialCommunityIcons name="brain" size={25} color={colors.text} />}
          />

          {/* Card 2: Pomodoro (Beige) */}
          <OrganicCard 
            title="Pomodoro Flow"
            subtitle="Balanced cycles of focus and rest."
            color={colors.beige}
            height={120}
            onPress={() => router.push('/pomodoro')}
            textColor={colors.text}
            icon={<AntDesign name="hourglass" size={20} color={colors.text} />}
          />

          {/* Card 3: Spaced Repetition (Soft Blue) */}
          <OrganicCard 
            title="Spaced Repetition (Coming Soon)"
            subtitle="The science of long-term retention.."
            color={colors.blue}
            height={120}
            textColor={colors.text}
            icon={<MaterialIcons name="repeat" size={20} color={colors.text} />}
          />

           {/* Card 4: Deep Work (Charcoal - Dark Mode Card) */}
           <OrganicCard 
            title="Deep Work (Coming Soon)"
            subtitle="Pure concentration for demanding tasks."
            color={isDark ? '#4A5568' : organicTheme.charcoal}
            height={120}
            textColor={isDark ? colors.text : organicTheme.bone}
            icon={<MaterialIcons name="waves" size={20} color={isDark ? colors.text : organicTheme.bone} />}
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
    fontSize: 35,
    fontFamily: 'PlayfairDisplay_400Regular', // Normal serif
    color: organicTheme.dark,
    lineHeight: 40,
  },
  heroTitleItalic: {
    fontFamily: 'PlayfairDisplay_400Regular_Italic', // Italic serif for "bloom"
    fontSize: 40,
    lineHeight: 50,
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
    marginBottom: 10,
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

