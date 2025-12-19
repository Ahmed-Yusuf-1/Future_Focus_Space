import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

export default function Layout(){
  return (
  <SafeAreaProvider>
    <Stack>
      <Stack.Screen name='signin' options={{headerShown: false}}/>
      <Stack.Screen name='signup'options={{headerShown: false}}/>
      <Stack.Screen name='(tabs)'options={{headerShown: false}}/>
      <Stack.Screen name='activeRecall'options={{headerShown: false}}/>
    </Stack>
    <StatusBar style="inverted" />
  </SafeAreaProvider>
  );
}