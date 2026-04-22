import { useEffect, useRef } from 'react'; // 1. Import useRef
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { doc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/firebaseConfig';
import { router, usePathname } from 'expo-router';
import { User } from 'firebase/auth';
import {
  getNotificationsEnabled,
  subscribeNotificationsEnabled,
  getSoundEffectsEnabled,
} from './notificationSettings';
import { getTechniqueRoute } from './studyTechniqueRoutes';

const INVITE_NOTIFICATION_CHANNEL_ID = 'focus-alerts-invites';
const LEGACY_EAS_PROJECT_IDS = ['61e1ae1b-2078-4c34-ad5f-6ff41a019a7b'];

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
  // Prevent duplicate handling when Expo emits repeated response events.
  const lastHandledResponseId = useRef<string | null>(null);
  const notificationsEnabledRef = useRef<boolean>(true);
  const pathname = usePathname();

  const getInviteIdFromNotificationData = (data: unknown): string | undefined => {
    if (!data || typeof data !== 'object') {
      return undefined;
    }

    const inviteId = (data as Record<string, unknown>).inviteId;
    if (typeof inviteId === 'string' && inviteId.trim().length > 0) {
      return inviteId;
    }

    return undefined;
  };

  const getRecipientUidFromNotificationData = (data: unknown): string | undefined => {
    if (!data || typeof data !== 'object') {
      return undefined;
    }

    const recipientUid = (data as Record<string, unknown>).recipientUid;
    if (typeof recipientUid === 'string' && recipientUid.trim().length > 0) {
      return recipientUid;
    }

    return undefined;
  };

  const getTechniqueFromNotificationData = (data: unknown): string | undefined => {
    if (!data || typeof data !== 'object') {
      return undefined;
    }

    const technique = (data as Record<string, unknown>).technique;
    if (typeof technique === 'string' && technique.trim().length > 0) {
      return technique;
    }

    return undefined;
  };

  const isCalendarEventNotification = (data: unknown): boolean => {
    if (!data || typeof data !== 'object') {
      return false;
    }

    return (data as Record<string, unknown>).source === 'calendar-event';
  };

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
    const receivedListener = Notifications.addNotificationReceivedListener(notification => {
      if (!notificationsEnabledRef.current) return;

      const data = notification.request.content.data;
      const recipientUid = getRecipientUidFromNotificationData(data);
      if (recipientUid && user?.uid && recipientUid !== user.uid) {
        return;
      }
      const inviteId = getInviteIdFromNotificationData(data);

      // Keep invite route param in sync when already on Pomodoro so the modal can open in-place.
      if (inviteId && pathname === '/pomodoro') {
        router.setParams({ invite: inviteId });
      }
    });

    const responseListener = Notifications.addNotificationResponseReceivedListener(response => {
      if (!notificationsEnabledRef.current) return;

      const notificationId = response.notification.request.identifier;

      if (lastHandledResponseId.current === notificationId) {
        return;
      }

      lastHandledResponseId.current = notificationId;

      const data = response.notification.request.content.data;
      const recipientUid = getRecipientUidFromNotificationData(data);
      if (recipientUid && user?.uid && recipientUid !== user.uid) {
        return;
      }
      const inviteId = getInviteIdFromNotificationData(data);

      if (inviteId) {
          // If already on Pomodoro, update params only; otherwise navigate in.
          if (pathname === '/pomodoro') {
            router.setParams({ invite: inviteId });
            return;
          }

          router.push({
            pathname: '/pomodoro',
            params: { invite: inviteId }
          }); 
          return;
      }

      const technique = getTechniqueFromNotificationData(data);
      const techniqueRoute = technique ? getTechniqueRoute(technique) : null;

      if (techniqueRoute && pathname !== techniqueRoute) {
        router.push(techniqueRoute as any);
        return;
      }

      if (!techniqueRoute && isCalendarEventNotification(data)) {
        router.push('/(tabs)/calender' as any);
      }
    });

    return () => {
      receivedListener.remove();
      responseListener.remove();
    };
  }, [pathname, user?.uid]); 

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
    // Keep token registration isolated so both auth and settings listeners can reuse it.
    
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(INVITE_NOTIFICATION_CHANNEL_ID, {
        name: 'focus-alerts',
        importance: Notifications.AndroidImportance.MAX,
        sound: 'default',
        vibrationPattern: [0, 250, 250, 250],
        enableVibrate: true,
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

      const configuredProjectId = String(
        Constants?.expoConfig?.extra?.eas?.projectId ??
        Constants?.easConfig?.projectId ??
        ''
      ).trim();

      const projectIdCandidates = [
        configuredProjectId,
        ...LEGACY_EAS_PROJECT_IDS,
      ].filter((candidateProjectId, index, list) => (
        Boolean(candidateProjectId) && list.indexOf(candidateProjectId) === index
      ));

      let pushTokenString = '';
      let resolvedProjectId: string | null = null;

      // Try current EAS project first, then known legacy IDs for backward compatibility.
      for (const candidateProjectId of projectIdCandidates) {
        try {
          const candidateToken = await Notifications.getExpoPushTokenAsync({ projectId: candidateProjectId });
          if (candidateToken?.data) {
            pushTokenString = candidateToken.data;
            resolvedProjectId = candidateProjectId;
            break;
          }
        } catch (tokenError) {
          console.warn('Push token fetch failed for projectId', candidateProjectId, tokenError);
        }
      }

      if (!pushTokenString) {
        return;
      }

     

      const currentUser = user || auth.currentUser;
      if (currentUser) {
        await setDoc(doc(db, 'users', currentUser.uid), {
            email: currentUser.email?.trim().toLowerCase() || null,
            emailLower: currentUser.email?.trim().toLowerCase() || null,
            pushProjectId: resolvedProjectId,
            pushToken: pushTokenString,
            lastActive: Date.now(),
        }, { merge: true });
      }
    } 
  }
}