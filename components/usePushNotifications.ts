import { useEffect } from 'react';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/firebaseConfig';
import { router } from 'expo-router';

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
    // -------------------------------------------------------------
    // 2. NEW LISTENER: Handle Taps 👆
    // -------------------------------------------------------------
    // This runs when the user taps a notification
    const responseListener = Notifications.addNotificationResponseReceivedListener(response => {
      // 1. Grab the hidden data we sent from the Cloud Function
      const data = response.notification.request.content.data;
      const inviteId = data.inviteId as string | undefined;

      console.log("User tapped notification for invite:", inviteId);

      // 2. Navigate to the right place! 🗺️
      // For now, let's just go to the 'invitations' screen (we'll build this next)
      // You can pass parameters like: router.push({ pathname: '/invites', params: { id: inviteId } });
      if (inviteId) {
          router.push({pathname: '/pomodoro',
                        params: {invite: inviteId}
          }); 
      }
    });

    // 3. Cleanup (Stop listening when the app closes)
    return () => {
      responseListener.remove();
    };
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