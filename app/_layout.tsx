/**
 * Root Layout Component
 * 
 * This is the main entry point for the app's navigation structure.
 * It handles:
 * - Custom font loading
 * - Firebase authentication state management
 * - Automatic navigation based on auth status
 * - Splash screen and loading animation display
 * - Push notification initialization
 */

// Navigation and routing imports from Expo Router
import { Stack, useRouter, useSegments, useRootNavigationState } from 'expo-router';
// Status bar styling
import { StatusBar } from 'expo-status-bar';
// Safe area context for handling notches and system UI
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
// Custom font loading hook
import { useFonts } from 'expo-font';
// Splash screen control for smooth app loading
import * as SplashScreen from 'expo-splash-screen';
import { Asset } from 'expo-asset';
// React hooks
import { useEffect, useState } from 'react';
// Firebase authentication instance
import {auth} from '@/firebase/firebaseConfig';
// Firebase auth types and listener
import { User, onAuthStateChanged, applyActionCode } from 'firebase/auth';
import { Alert } from 'react-native';
// Custom hook for handling push notifications
import { usePushNotifications } from '@/components/usePushNotifications';
import { useInactivityReengagement } from '@/components/useInactivityReengagement';
// Global hamburger menu component
import HamburgerMenu from '@/components/HamburgerMenu';
// Dark mode theme provider
import { ThemeProvider, useTheme } from '@/components/ThemeContext';
import { recordDailyLaunch } from '@/components/launchStreak';
import { useDailyUsageTracker } from '@/components/dailyUsageHeatmap';
import {
  PlayfairDisplay_400Regular,
  PlayfairDisplay_400Regular_Italic,
} from '@expo-google-fonts/playfair-display';
import { Lato_400Regular } from '@expo-google-fonts/lato';
import * as Linking from 'expo-linking';
//testing
import { useNavigationGuard } from '../components/useNavigationGuard';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Prevent the splash screen from auto-hiding until we're ready
SplashScreen.preventAutoHideAsync().catch(() => {});

function ThemedStatusBar() {
  const { isDark } = useTheme();
  return <StatusBar style={isDark ? 'light' : 'dark'} />;
}

function ThemedAppShell({
  isAuthScreen,
  user,
}: {
  isAuthScreen: boolean;
  user: User | null;
}) {
  const { colors } = useTheme();

  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.gradientStart }} edges={['bottom']}>
        {/* Keep transition surface themed to prevent white flash during route mounts. */}
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'slide_from_right',
            gestureEnabled: true,
            freezeOnBlur: true,
            animationDuration: 90,
            contentStyle: { backgroundColor: colors.gradientStart },
          }}
        >
          {/* Index/Landing page - typically redirects based on auth state */}
          <Stack.Screen name='index' />
          {/* Authentication screens */}
          <Stack.Screen name='signin' />
          <Stack.Screen name='signup' />
          <Stack.Screen name='forgot-password' />
          <Stack.Screen
            name='onboarding'
            options={{
              animation: 'slide_from_right',
              animationDuration: 180,
            }}
          />
          {/* Main tabbed interface (home, calendar, profile, settings) */}
          <Stack.Screen
            name='(tabs)'
            options={{
              animation: 'fade_from_bottom',
              animationDuration: 180,
            }}
          />
          {/* Feature screens accessible from main app */}
          <Stack.Screen name='activeRecall' />
          <Stack.Screen name='pomodoro' />
          <Stack.Screen name='spacedRepetition' />
          <Stack.Screen name='spacedRepetitionBlock' />
          <Stack.Screen name='deepWork' />
          <Stack.Screen name='editProfile' />
          <Stack.Screen name='autoStartTimers' />
          <Stack.Screen name='about' />
          <Stack.Screen name='helpSupport' />
          <Stack.Screen name='privacySecurity' />
        </Stack>
      </SafeAreaView>
      {/* Hamburger menu overlay — only on authenticated screens */}
      {!isAuthScreen && user && <HamburgerMenu />}
      {/* Status bar with dark text for light backgrounds */}
      <ThemedStatusBar />
    </SafeAreaProvider>
  );
}

export default function Layout(){
  // Load custom fonts used throughout the app
  // Returns [loaded, error] - loaded is true when fonts are ready
  const [loaded, error] = useFonts({
    'SanMarinoBeach-2OOLW': require('../assets/fonts/SanMarinoBeach-2OOLW.ttf'),
    'KGBrokenVesselsSketch': require('../assets/fonts/KGBrokenVesselsSketch.ttf'),
    'ArchivoBlack-Regular': require('../assets/fonts/ArchivoBlack-Regular.ttf'),
    'digital-7.regular': require('../assets/fonts/digital-7.regular.ttf'),
    'bungee.shade-regular': require('../assets/fonts/bungee.shade-regular.otf'),
    PlayfairDisplay_400Regular,
    PlayfairDisplay_400Regular_Italic,
    Lato_400Regular,
  });

  // State for tracking the current authenticated user (null if not logged in)
  const [user, setUser] = useState<User | null>(null);
  // Tracks whether Firebase auth has finished initializing
  const [authInitialized, setAuthInitialized] = useState(false);
  const [assetsLoaded, setAssetsLoaded] = useState(false);
  const [hasSeenOnboarding, setHasSeenOnboarding] = useState<boolean | null>(null);
  // Ensures minimum loading animation display time for better UX
  const [minLoadingComplete, setMinLoadingComplete] = useState(false);
  const [isReadyForced, setIsReadyForced] = useState(false);
  
  // Navigation hooks from Expo Router
  const router = useRouter();           // For programmatic navigation
  const segments = useSegments();
  const firstSegment = segments[0];        // Current route segments (e.g., ['(tabs)', 'main'])
  const navigationState = useRootNavigationState(); // Root navigation state

  /**
   * Safety Fallback & Minimum Loading Timer
   * Guarantees that even if assets or auth take time, the splash screen will dismiss
   * within at most 2.5 seconds so the app never hangs indefinitely.
   */
  useEffect(() => {
    const minTimer = setTimeout(() => {
      setMinLoadingComplete(true);
    }, 500);

    const fallbackTimer = setTimeout(() => {
      setIsReadyForced(true);
      setAssetsLoaded(true);
      setAuthInitialized(true);
      setMinLoadingComplete(true);
    }, 2500);

    return () => {
      clearTimeout(minTimer);
      clearTimeout(fallbackTimer);
    };
  }, []);

  useEffect(() => {
    const preloadAssets = async () => {
      try {
        await Promise.race([
          Asset.loadAsync([
            require('../assets/animations/Loading sand clock.json'),
            require('../assets/animations/Business team.json'),
            require('../assets/animations/Education.json'),
            require('../assets/animations/Coworkers make break.json'),
            require('../assets/animations/Learning.json'),
            require('../assets/animations/STudy3.json'),
            require('../assets/animations/Study.json'),
            require('../assets/animations/Teaching study Two girls with books and a skateboard..json'),
            require('../assets/animations/break animations/break.json'),
            require('../assets/animations/break animations/Home.json'),
            require('../assets/animations/break animations/relax (1).json'),
            require('../assets/animations/break animations/Relax (2).json'),
            require('../assets/animations/break animations/Relax.json'),
            require('../assets/animations/break animations/walk.json'),
            require('../assets/animations/Tree.json'),
            require('../assets/images/icon.png'),
            require('../assets/sounds/session time.mp3'),
            require('../assets/sounds/break time.mp3'),
            require('../assets/sounds/long_break_time.wav'),
          ]),
          new Promise((resolve) => setTimeout(resolve, 2000)),
        ]);
      } catch {
      } finally {
        setAssetsLoaded(true);
      }
    };

    preloadAssets();
  }, []);

  // Initialize push notifications for the current user
  // This hook handles token registration and notification listeners
  usePushNotifications(user);
  useDailyUsageTracker(user?.uid);
  useInactivityReengagement(user, segments.join('/'));

  /**
   * Authentication State Listener Effect
   * Subscribes to Firebase auth state changes and updates local state
   * Runs once on mount and cleans up subscription on unmount
   */
  useEffect(() => {
    // onAuthStateChanged returns an unsubscribe function
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      // Block redirects until onboarding state is recalculated for newly signed-in users.
      setHasSeenOnboarding(currentUser ? null : true);
      // Update user state with current auth user (or null if signed out)
      setUser(currentUser);
      // Mark auth as initialized so navigation logic can proceed
      setAuthInitialized(true);
    });

    // Cleanup: unsubscribe from auth listener when component unmounts
    return unsubscribe;
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadOnboardingStatus = async () => {
      if (!user) {
        if (isMounted) {
          setHasSeenOnboarding(true);
        }
        return;
      }

      const onboardingKey = `onboardingSeen:${user.uid}`;
      const forceOnboardingKey = `forceOnboarding:${user.uid}`;

      try {
        const forceOnboarding = await AsyncStorage.getItem(forceOnboardingKey);
        if (!isMounted) return;

        if (forceOnboarding === '1') {
          setHasSeenOnboarding(false);
          return;
        }

        const stored = await AsyncStorage.getItem(onboardingKey);
        if (!isMounted) return;

        if (stored === '1') {
          setHasSeenOnboarding(true);
          return;
        }

        const creationTime = user.metadata?.creationTime;
        const lastSignInTime = user.metadata?.lastSignInTime;
        const isFirstLogin = !!creationTime && !!lastSignInTime && creationTime === lastSignInTime;

        if (!isFirstLogin) {
          await AsyncStorage.setItem(onboardingKey, '1');
          if (!isMounted) return;
          setHasSeenOnboarding(true);
          return;
        }

        setHasSeenOnboarding(false);
      } catch {
        if (isMounted) {
          setHasSeenOnboarding(true);
        }
      }
    };

    // Block navigation while the asynchronous onboarding lookup refreshes.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHasSeenOnboarding(null);
    loadOnboardingStatus();

    return () => {
      isMounted = false;
    };
  }, [user, firstSegment]);

  /**
   * Deep Link Listener Effect
   * Catches incoming links (like email verification) and processes them
   */
  useEffect(() => {
    const handleUrl = async (url: string | null) => {
      if (!url) return;

      // Parse the URL to get the query parameters
      const parsedUrl = Linking.parse(url);
      const { queryParams } = parsedUrl;

      // Check if this is an email verification link
      if (queryParams?.mode === 'verifyEmail' && typeof queryParams?.oobCode === 'string') {
        try {
          // Tell Firebase to verify the email using the code from the link
          await applyActionCode(auth, queryParams.oobCode);
          
          Alert.alert("Success! 🎉", "Your email has been successfully verified.");
          
          // If the user is currently logged in, refresh their profile so the app knows they are verified
          if (auth.currentUser) {
            await auth.currentUser.reload();
          }
        } catch {
          Alert.alert("Verification Failed", "The verification link is invalid or has expired.");
        }
      }
    };

    // 1. Check if the app was opened from a cold start via a deep link
    Linking.getInitialURL().then(handleUrl);

    // 2. Listen for incoming links while the app is already open/in the background
    const subscription = Linking.addEventListener('url', ({ url }) => {
      handleUrl(url);
    });

    // Cleanup listener on unmount
    return () => {
      subscription.remove();
    };
  }, []);

  useEffect(() => {
    if (!authInitialized) return;

    recordDailyLaunch(user?.uid);
  }, [authInitialized, user?.uid]);
 
  const appBootReady = isReadyForced || (((!!loaded || !!error) && authInitialized && minLoadingComplete && assetsLoaded));

  /**
   * Splash Screen Visibility Effect
   * Keep native splash visible until app boot is fully ready,
   * then hide exactly once to avoid startup flicker.
   */
  useEffect(() => {
    if (appBootReady) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [appBootReady]);

  /**
   * Navigation Guard Effect
   * Handles automatic routing based on authentication state:
   * - Redirects authenticated users away from sign-in/sign-up pages
   * - Redirects unauthenticated users to sign-in when accessing protected routes
   * - Handles initial routing from the index page
   */
  useEffect(() => {
    // Wait for all prerequisites before making navigation decisions:
    // - Fonts must be loaded for proper UI rendering
    // - Auth must be initialized to know user state
    // - Minimum loading time must pass for smooth UX
    // - Navigation must be ready to accept route changes
    if (!appBootReady || !navigationState?.key) return;
    if (user && hasSeenOnboarding === null) return;

    // Check if user is currently on an authentication page (signin or signup)
    const inAuthGroup =
      segments[0] === 'signin' ||
      segments[0] === 'signup' ||
      segments[0] === 'forgot-password';
    const currentSegment = segments[0] as string | undefined;
    const inOnboarding = currentSegment === 'onboarding';
    const inTabsGroup = currentSegment === '(tabs)';
    const requiresEmailVerification =
      !!user?.providerData?.some((provider) => provider.providerId === 'password') &&
      !user?.emailVerified;
    // Check if user is on the root index page
    const isIndexPage = (segments as string[]).length === 0 || currentSegment === 'index' || currentSegment === undefined;

    // During onboarding -> main transition, avoid acting on stale onboarding state.
    if (user && inTabsGroup && hasSeenOnboarding === false) {
      return;
    }

    if (user && hasSeenOnboarding === false && !inOnboarding && currentSegment !== 'signup') {
      router.replace('/onboarding');
      return;
    }

    if (user && requiresEmailVerification && !inOnboarding) {
      router.replace('/onboarding');
      return;
    }

    if (user && hasSeenOnboarding === true && inOnboarding && !requiresEmailVerification) {
      router.replace('/(tabs)/main');
      return;
    }

    // Resolve signup destination explicitly to avoid flashing main before onboarding.
    if (user && currentSegment === 'signup') {
      if (hasSeenOnboarding === false || requiresEmailVerification) {
        router.replace('/onboarding');
      } else {
        router.replace('/(tabs)/main');
      }
      return;
    }

    if (user && inAuthGroup) {
      // Scenario 1: User is signed in but viewing auth pages
      // Redirect them to the main app since they're already authenticated
      if (requiresEmailVerification) {
        router.replace('/onboarding');
      } else {
        router.replace('/(tabs)/main');
      }
    } else if (!user && !inAuthGroup && !isIndexPage) {
      // Scenario 2: User is NOT signed in and trying to access protected routes
      // Redirect them to sign-in page
      router.replace('/signin');
    } else if (isIndexPage) {
      // Scenario 3: User is on the index/landing page
      // Route them based on their authentication status
      if (user) {
        if (requiresEmailVerification) {
          router.replace('/onboarding');
        } else {
          router.replace('/(tabs)/main');
        }
      } else {
        router.replace('/signin');        // Not authenticated -> go to sign in
      }
    }
  }, [user, appBootReady, segments, navigationState?.key, hasSeenOnboarding, router]);

  // Determine if the app is still in a loading state
  // While true, keep native splash on screen.
  const isLoading = !appBootReady;

  /**
   * Loading State UI
   * Keep rendering paused while native splash is visible.
   */
  if (isLoading) {
    return null;
  }

  /**
   * Main App Navigation Structure
   * Uses Stack navigator with all headers hidden for custom UI
   * 
   * Screen hierarchy:
   * - index: Landing/redirect page
   * - signin: Sign in authentication screen
   * - signup: Sign up authentication screen
   * - (tabs): Tab navigator containing main app screens
   * - activeRecall: Active recall study feature screen
   * - pomodoro: Pomodoro timer feature screen
   */
  // Determine if we're on an authenticated (non-auth) screen
  const currentSegment = segments[0] as string | undefined;
  const isAuthScreen =
    !currentSegment ||
    currentSegment === 'index' ||
    currentSegment === 'signin' ||
    currentSegment === 'signup' ||
    currentSegment === 'forgot-password' ||
    currentSegment === 'onboarding';

  return (
    <ThemeProvider>
      <ThemedAppShell isAuthScreen={isAuthScreen} user={user} />
    </ThemeProvider>
  );
}
