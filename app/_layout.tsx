import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

SplashScreen.preventAutoHideAsync();

export default function Layout(){
  const [loaded, error] = useFonts({
    'SanMarinoBeach-2OOLW': require('../assets/fonts/SanMarinoBeach-2OOLW.ttf'),
    'KGBrokenVesselsSketch': require('../assets/fonts/KGBrokenVesselsSketch.ttf'),
    'ArchivoBlack-Regular': require('../assets/fonts/ArchivoBlack-Regular.ttf'),
    'digital-7.regular': require('../assets/fonts/digital-7.regular.ttf')
  });

  useEffect(() => {
    if (loaded || error){
      SplashScreen.hideAsync();
    }
  }, [loaded, error]);

  if (!loaded && !error){
    return null;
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