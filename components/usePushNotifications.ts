import { useEffect, useRef } from 'react'; // 1. Import useRef
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/firebaseConfig';
import { router } from 'expo-router';
import { User } from 'firebase/auth';
import {
  getNotificationsEnabled,
  subscribeNotificationsEnabled,
  getSoundEffectsEnabled,
} from './notificationSettings';

Notifications.setNotificationHandler({
  handleNotification: async () => {
    const [enabled, soundEnabled] = await Promise.all([
      getNotificationsEnabled(),
      getSoundEffectsEnabled(),
    ]);
    return {
      shouldPlaySound: enabled && soundEnabled,
      shouldSetBadge: false,
      shouldShowBanner: enabled,
      shouldShowList: enabled,
    };
  },
});

export function usePushNotifications(user: User | null) {
  // 2. Create a "Ref" to remember the last notification we handled
  const lastHandledResponseId = useRef<string | null>(null);
  const notificationsEnabledRef = useRef<boolean>(true);

  useEffect(() => {
    let mounted = true;

    getNotificationsEnabled().then(enabled => {
      if (mounted) {
        notificationsEnabledRef.current = enabled;
      }
    });

    const unsubscribe = subscribeNotificationsEnabled(enabled => {
      notificationsEnabledRef.current = enabled;
    });

    return () => {
      mounted = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    const responseListener = Notifications.addNotificationResponseReceivedListener(response => {
      if (!notificationsEnabledRef.current) return;

      // 3. Get the unique ID of this specific notification event
      const notificationId = response.notification.request.identifier;

      // 🛑 THE BOUNCER: If we just handled this ID, stop immediately.
      if (lastHandledResponseId.current === notificationId) {
        
        return;
      }

      // ✅ If new, mark it as handled and proceed
      lastHandledResponseId.current = notificationId;

      const data = response.notification.request.content.data;
      const inviteId = data.inviteId as string | undefined;

      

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
    const syncPushRegistration = async () => {
      if (!user) return;

      const enabled = await getNotificationsEnabled();
      notificationsEnabledRef.current = enabled;

      if (!enabled) {
        await setDoc(doc(db, 'users', user.uid), { pushToken: null }, { merge: true });
        return;
      }

      registerForPushNotificationsAsync();
    };

    syncPushRegistration();
  }, [user]);

  useEffect(() => {
    if (!user) return;

    const unsubscribe = subscribeNotificationsEnabled(async enabled => {
      notificationsEnabledRef.current = enabled;

      if (!enabled) {
        await setDoc(doc(db, 'users', user.uid), { pushToken: null }, { merge: true });
        await Notifications.cancelAllScheduledNotificationsAsync();
        return;
      }

      await registerForPushNotificationsAsync();
    });

    return unsubscribe;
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
       
        return;
      }

      const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
      const pushTokenString = (
        await Notifications.getExpoPushTokenAsync({ projectId })
      ).data;

     

      const currentUser = user || auth.currentUser;
      if (currentUser) {
        await setDoc(doc(db, 'users', currentUser.uid), {
            email: currentUser.email,
            pushToken: pushTokenString,
            lastActive: Date.now(),
        }, { merge: true });
      }
    } 
  }
}