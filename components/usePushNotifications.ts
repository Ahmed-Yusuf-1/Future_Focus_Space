import { useEffect } from 'react';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/firebaseConfig'; 

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true, // Show the banner!
    shouldPlaySound: true, // Play the sound!
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export function usePushNotifications() {
  
  useEffect(() => {
    registerForPushNotificationsAsync();
  }, []);

  async function registerForPushNotificationsAsync() {
    // 1. Setup for Android (required for notifications to work)
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('focus-alerts', {
        name: 'focus-alerts',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });
    }

    // 2. Only run this on a physical device (Emulators doesn't always support push)
    if (Device.isDevice) {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      // If we don't have permission, ask for it!
      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.log('Permission not granted for push notifications!');
        return;
      }

      // 3. Get the Token
      const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
      const pushTokenString = (
        await Notifications.getExpoPushTokenAsync({ projectId })
      ).data;

      console.log("My Push Token:", pushTokenString);

      // 4. SAVE TO FIRESTORE (The "Phone Book" Step) 📒
      const user = auth.currentUser;
      if (user) {
        // We save to 'users/{uid}'
        // We include the 'email' field so we can search for it later!
        await setDoc(doc(db, 'users', user.uid), {
            email: user.email,
            pushToken: pushTokenString,
            lastActive: Date.now(), // Helpful for debugging
        }, { merge: true }); // 'merge' means we won't overwrite other profile data if we add it later
      }

    } else {
      console.log('Must use physical device for Push Notifications');
    }
  }
}