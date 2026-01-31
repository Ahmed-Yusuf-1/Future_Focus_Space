import { useEffect, useRef } from 'react'; // 1. Import useRef
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/firebaseConfig';
import { router } from 'expo-router';
import { User } from 'firebase/auth';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

export function usePushNotifications(user: User | null) {
  // 2. Create a "Ref" to remember the last notification we handled
  const lastHandledResponseId = useRef<string | null>(null);

  useEffect(() => {
    const responseListener = Notifications.addNotificationResponseReceivedListener(response => {
      // 3. Get the unique ID of this specific notification event
      const notificationId = response.notification.request.identifier;

      // 🛑 THE BOUNCER: If we just handled this ID, stop immediately.
      if (lastHandledResponseId.current === notificationId) {
        console.log("🚫 Duplicate notification event blocked:", notificationId);
        return;
      }

      // ✅ If new, mark it as handled and proceed
      lastHandledResponseId.current = notificationId;

      const data = response.notification.request.content.data;
      const inviteId = data.inviteId as string | undefined;

      console.log("User tapped notification for invite:", inviteId);

      if (inviteId) {
          // Use 'replace' instead of 'push' to avoid stacking if user taps multiple times rapidly
          // (Optional, but 'push' is usually fine with the duplicate check above)
          router.push({
            pathname: '/pomodoro',
            params: { invite: inviteId }
          }); 
      }
    });

    return () => {
      responseListener.remove();
    };
  }, []); 

  // Registration Effect (Kept separate as per previous fix)
  useEffect(() => {
    if (user) {
        registerForPushNotificationsAsync();
    }
  }, [user]);

  async function registerForPushNotificationsAsync() {
    // ... (Keep this function exactly the same as you had it) ...
    // Copy/paste your existing register logic here
    
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('focus-alerts', {
        name: 'focus-alerts',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });
    }

    if (Device.isDevice) {
      const { status: existingStatus } = await Notifications.getPermissionsAsync();
      let finalStatus = existingStatus;

      if (existingStatus !== 'granted') {
        const { status } = await Notifications.requestPermissionsAsync();
        finalStatus = status;
      }

      if (finalStatus !== 'granted') {
        console.log('Permission not granted for push notifications!');
        return;
      }

      const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
      const pushTokenString = (
        await Notifications.getExpoPushTokenAsync({ projectId })
      ).data;

      console.log("My Push Token:", pushTokenString);

      const currentUser = user || auth.currentUser;
      if (currentUser) {
        await setDoc(doc(db, 'users', currentUser.uid), {
            email: currentUser.email,
            pushToken: pushTokenString,
            lastActive: Date.now(),
        }, { merge: true });
      }
    } else {
      console.log('Must use physical device for Push Notifications');
    }
  }
}