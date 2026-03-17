import React, { useEffect } from 'react';
import { View, Text, StyleSheet, StatusBar, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {useRouter} from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {auth} from '../../firebase/firebaseConfig';
import { MaterialCommunityIcons, AntDesign, MaterialIcons } from '@expo/vector-icons';
import { useFonts, PlayfairDisplay_400Regular, PlayfairDisplay_400Regular_Italic } from '@expo-google-fonts/playfair-display';
import { Lato_400Regular } from '@expo-google-fonts/lato';
import { useTheme } from '../../components/ThemeContext';
import { OrganicCard, organicTheme } from '../../components/OrganicCard';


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

  useEffect(() => {
    router.prefetch('/activeRecall');
    router.prefetch('/pomodoro');
  }, [router]);

  // Load typography used across this screen.
  const [fontsLoaded] = useFonts({
    PlayfairDisplay_400Regular,
    PlayfairDisplay_400Regular_Italic,
    Lato_400Regular,
  });
  
  // Read lightweight user metadata for the welcome banner.
  const currentUser = auth.currentUser;
  const user = currentUser?.displayName?.trim().split(/\s+/)[0];
  const creationTime = currentUser?.metadata?.creationTime;
  const lastSigninTime = currentUser?.metadata?.lastSignInTime;
  const isWelcomeLoading = !!currentUser && !user;

  if (!fontsLoaded) {
    return <View style={{ flex: 1, backgroundColor: colors.gradientStart }} />;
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
              {isWelcomeLoading ? (
                <View style={styles.loadingWelcomeRow}>
                  <ActivityIndicator size="small" color={colors.text} />
                  <Text style={[styles.tagText, { color: colors.text }]}>Loading welcome...</Text>
                </View>
              ) : user ? (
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
                This is{'\n'}
                 <Text style={styles.heroTitleItalic}>Your Focus Space.</Text>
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
    marginBottom: 30,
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
  loadingWelcomeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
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
    marginBottom: 5,
    marginLeft: 5,
  },
  gridContainer: {
    gap: 12,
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

