import { Stack, useRouter, useSegments, useRootNavigationState } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState, useCallback } from 'react';
import {auth} from '@/firebase/firebaseConfig';
import { User, onAuthStateChanged } from 'firebase/auth';
import LottieView from 'lottie-react-native';
import {View} from 'react-native';
import { usePushNotifications } from '@/components/usePushNotifications';

SplashScreen.preventAutoHideAsync();

export default function Layout(){
  const [loaded, error] = useFonts({
    'SanMarinoBeach-2OOLW': require('../assets/fonts/SanMarinoBeach-2OOLW.ttf'),
    'KGBrokenVesselsSketch': require('../assets/fonts/KGBrokenVesselsSketch.ttf'),
    'ArchivoBlack-Regular': require('../assets/fonts/ArchivoBlack-Regular.ttf'),
    'digital-7.regular': require('../assets/fonts/digital-7.regular.ttf')
  });
  const [user, setUser] = useState<User | null>(null);
  const [authInitialized, setAuthInitialized] = useState(false);
  const [minLoadingComplete, setMinLoadingComplete] = useState(false);
  const router = useRouter();
  const segments = useSegments();
  const navigationState = useRootNavigationState();

  // Minimum loading time to show animation (1.5 seconds)
  useEffect(() => {
    const timer = setTimeout(() => {
      setMinLoadingComplete(true);
    }, 2000);

    return () => clearTimeout(timer);
  }, []);

  usePushNotifications(user);

  // Listen to auth state changes
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      console.log('Auth state changed:', currentUser?.email || 'No user');
      setUser(currentUser);
      setAuthInitialized(true);
    });

    return unsubscribe;
  }, []);
 
  // Hide splash screen when fonts are loaded
  useEffect(() => {
    if (loaded || error){
      SplashScreen.hideAsync();
    }
  }, [loaded, error]);

  // Handle navigation based on auth state
  useEffect(() => {
    // Wait for fonts, auth initialization, minimum loading time, and navigation to be ready
    if (!loaded || !authInitialized || !minLoadingComplete || !navigationState?.key) return;

    const inAuthGroup = segments[0] === 'signin' || segments[0] === 'signup';
    const currentSegment = segments[0] as string | undefined;
    const isIndexPage = (segments as string[]).length === 0 || currentSegment === 'index' || currentSegment === undefined;

    console.log('Navigation check - User:', !!user, 'Segments:', segments, 'InAuth:', inAuthGroup, 'IsIndex:', isIndexPage);

    if (user && inAuthGroup) {
      // User is signed in but on auth page, redirect to main
      router.replace('/(tabs)/main');
    } else if (!user && !inAuthGroup && !isIndexPage) {
      // User is not signed in and not on auth page, redirect to signin
      router.replace('/signin');
    } else if (isIndexPage) {
      // On index page, redirect based on auth state
      if (user) {
        router.replace('/(tabs)/main');
      } else {
        router.replace('/signin');
      }
    }
  }, [user, authInitialized, loaded, segments, navigationState?.key, minLoadingComplete]);

  // Show loading animation while fonts loading, checking auth, or minimum time not met
  const isLoading = !loaded || !authInitialized || !minLoadingComplete;

  if (isLoading) {
    return (
      <View style={{flex: 1, justifyContent:'center', alignItems:'center', backgroundColor: '#ffffff'}}>
        <LottieView
          source={require('../assets/animations/hour glass.json')}
          autoPlay
          loop
          renderMode="AUTOMATIC"
          style={{width: 300, height: 300}}
        />
      </View>
    );
  }

  return (
  <SafeAreaProvider>
    <Stack>
      <Stack.Screen name='index' options={{headerShown: false}}/>
      <Stack.Screen name='signin' options={{headerShown: false}}/>
      <Stack.Screen name='signup'options={{headerShown: false}}/>
      <Stack.Screen name='(tabs)'options={{headerShown: false}}/>
      <Stack.Screen name='activeRecall'options={{headerShown: false}}/>
      <Stack.Screen name='pomodoro'options={{headerShown: false}}/>
    </Stack>
    <StatusBar style="dark" />
  </SafeAreaProvider>
  );
}