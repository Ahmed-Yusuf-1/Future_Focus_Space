import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, StatusBar, ActivityIndicator, Animated, Easing } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import {useRouter} from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {auth} from '../../firebase/firebaseConfig';
import { MaterialCommunityIcons, AntDesign, MaterialIcons } from '@expo/vector-icons';
import { useFonts, PlayfairDisplay_400Regular, PlayfairDisplay_400Regular_Italic } from '@expo-google-fonts/playfair-display';
import { Lato_400Regular } from '@expo-google-fonts/lato';
import { useTheme } from '../../components/ThemeContext';
import { OrganicCard, organicTheme } from '../../components/OrganicCard';
import { useNavigationGuard } from '../../components/useNavigationGuard';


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
  const runGuardedNavigation = useNavigationGuard();
  const { isDark, colors } = useTheme();
  const [isGrowPrefix, setIsGrowPrefix] = useState(false);
  const animatedFirstLetterOpacity = useRef(new Animated.Value(1)).current;
  const animatedFirstLetterTranslateY = useRef(new Animated.Value(0)).current;
  const animatedSecondLetterOpacity = useRef(new Animated.Value(1)).current;
  const animatedSecondLetterTranslateY = useRef(new Animated.Value(0)).current;
  const isPrefixAnimating = useRef(false);

  useEffect(() => {
    router.prefetch('/activeRecall');
    router.prefetch('/pomodoro');
  }, [router]);

  useEffect(() => {
    const runPrefixSwap = () => {
      if (isPrefixAnimating.current) return;
      isPrefixAnimating.current = true;

      const letterStaggerDelay = 125;

      Animated.stagger(letterStaggerDelay, [
        Animated.parallel([
          Animated.timing(animatedFirstLetterOpacity, {
            toValue: 0,
            duration: 250,
            easing: Easing.out(Easing.quad),
            useNativeDriver: false,
          }),
          Animated.timing(animatedFirstLetterTranslateY, {
            toValue: 10,
            duration: 250,
            easing: Easing.out(Easing.quad),
            useNativeDriver: false,
          }),
        ]),
        Animated.parallel([
          Animated.timing(animatedSecondLetterOpacity, {
            toValue: 0,
            duration: 250,
            easing: Easing.out(Easing.quad),
            useNativeDriver: false,
          }),
          Animated.timing(animatedSecondLetterTranslateY, {
            toValue: 10,
            duration: 250,
            easing: Easing.out(Easing.quad),
            useNativeDriver: false,
          }),
        ]),
      ]).start(() => {
        setIsGrowPrefix((prev) => !prev);

        // Bring the next prefix from above after the old one has fully exited.
        animatedFirstLetterTranslateY.setValue(-14);
        animatedSecondLetterTranslateY.setValue(-14);

        Animated.stagger(letterStaggerDelay, [
          Animated.parallel([
            Animated.timing(animatedFirstLetterOpacity, {
              toValue: 1,
              duration: 320,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: false,
            }),
            Animated.timing(animatedFirstLetterTranslateY, {
              toValue: 0,
              duration: 320,
              easing: Easing.out(Easing.back(1.05)),
              useNativeDriver: false,
            }),
          ]),
          Animated.parallel([
            Animated.timing(animatedSecondLetterOpacity, {
              toValue: 1,
              duration: 320,
              easing: Easing.out(Easing.cubic),
              useNativeDriver: false,
            }),
            Animated.timing(animatedSecondLetterTranslateY, {
              toValue: 0,
              duration: 320,
              easing: Easing.out(Easing.back(1.05)),
              useNativeDriver: false,
            }),
          ]),
        ]).start(() => {
          isPrefixAnimating.current = false;
        });
      });
    };

    const firstFlipTimeout = setTimeout(runPrefixSwap, 1800);
    const intervalId = setInterval(runPrefixSwap, 3000);

    return () => {
      clearTimeout(firstFlipTimeout);
      clearInterval(intervalId);
    };
  }, [animatedFirstLetterOpacity, animatedFirstLetterTranslateY, animatedSecondLetterOpacity, animatedSecondLetterTranslateY]);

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
  const currentPrefixLetters = isGrowPrefix ? ['g', 'r'] : ['f', 'l'];
  const pushOnce = (route: string) => runGuardedNavigation(() => router.push(route as any));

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
            <Text style={[styles.heroTitle, { color: colors.text }]}>Your Space</Text>
            <View style={styles.heroLineRow}>
              <Text style={[styles.heroTitleItalic, { color: colors.text }]}>to let your mind </Text>
              <View style={styles.heroWordPrefixContainer}>
                <Animated.Text
                  style={[
                    styles.heroWordPrefix,
                    {
                      color: colors.text,
                      opacity: animatedFirstLetterOpacity,
                      transform: [{ translateY: animatedFirstLetterTranslateY }],
                    },
                  ]}
                >
                  <Text style={styles.heroWordPrefixGuard}>{'\u00A0'}</Text>
                  {currentPrefixLetters[0]}
                </Animated.Text>
                <Animated.Text
                  style={[
                    styles.heroWordPrefix,
                    styles.heroWordPrefixSecond,
                    {
                      color: colors.text,
                      opacity: animatedSecondLetterOpacity,
                      transform: [{ translateY: animatedSecondLetterTranslateY }],
                    },
                  ]}
                >
                  {currentPrefixLetters[1]}
                </Animated.Text>
              </View>
              <Text style={[styles.heroTitleItalic, { color: colors.text }]}>ow</Text>
            </View>
            <Text style={[styles.heroSubtitle, { color: colors.text }]}>
                a collection of learning and productivity techniques to help you optimize the way you learn.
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
            onPress={() => pushOnce('/activeRecall')}
            textColor={colors.text}
            icon={<MaterialCommunityIcons name="brain" size={25} color={colors.text} />}
          />

          {/* Card 2: Pomodoro (Beige) */}
          <OrganicCard 
            title="Pomodoro Flow"
            subtitle="Balanced cycles of focus and rest."
            color={colors.beige}
            height={120}
            onPress={() => pushOnce('/pomodoro')}
            textColor={colors.text}
            icon={<AntDesign name="hourglass" size={20} color={colors.text} />}
          />

          {/* Card 3: Spaced Repetition (Soft Blue) */}
          <OrganicCard 
            title="Spaced Repetition (In Progress)"
            subtitle="The science of long-term retention.."
            color={colors.blue}
            height={120}
            onPress={() => pushOnce('/spacedRepetition')}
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
    lineHeight: 45,
  },
  heroTitleItalic: {
    fontFamily: 'PlayfairDisplay_400Regular_Italic', // Italic serif for "bloom"
    fontSize: 40,
    lineHeight: 50,
  },
  heroLineRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    overflow: 'visible',
  },
  heroWordPrefixContainer: {
    flexDirection: 'row',
    overflow: 'visible',
    marginLeft: -5,
    marginRight: -1,
  },
  heroWordPrefix: {
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    fontSize: 40,
    lineHeight: 50,
    overflow: 'visible',
  },
  heroWordPrefixSecond: {
    marginLeft: 1,
  },
  heroWordPrefixGuard: {
    color: 'transparent',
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
    gap: 15,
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

