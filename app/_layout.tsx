import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import {auth} from '@/firebase/firebaseConfig';
import { User } from 'firebase/auth';
import LottieView from 'lottie-react-native';
import { useRouter } from 'expo-router';
import {View} from 'react-native';

SplashScreen.preventAutoHideAsync();

export default function Layout(){
  const [loaded, error] = useFonts({
    'SanMarinoBeach-2OOLW': require('../assets/fonts/SanMarinoBeach-2OOLW.ttf'),
    'KGBrokenVesselsSketch': require('../assets/fonts/KGBrokenVesselsSketch.ttf'),
    'ArchivoBlack-Regular': require('../assets/fonts/ArchivoBlack-Regular.ttf'),
    'digital-7.regular': require('../assets/fonts/digital-7.regular.ttf')
  });
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  

  useEffect(() => {
          const unsubscribe = auth.onAuthStateChanged((user) => {
              setUser(user);
              setLoading(false);
          });

          return unsubscribe;
  }, []);
 
  useEffect(() => {
    if (loaded || error){
      SplashScreen.hideAsync();
    }
  }, [loaded, error]);

 
  useEffect(() => {
    if (!loaded || loading) return;

    if(user){
      router.replace('/(tabs)/main')
    }
    else {
      router.replace('/signin')
    }

  }, [user, loading, loaded]);

  if (!loaded && !error){
    return null;
  };

  if(loading){
    return(
      <View style={{flex: 1, justifyContent:'center', alignItems:'center',}}>
        <LottieView
      source={require('../assets/animations/hour glass.json')}
      autoPlay
      style={{width: 200, height: 110}}
      />
      </View> 
    )
  };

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