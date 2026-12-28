import { useEffect, useRef, useState } from 'react';
import { Stack, useRouter, useSegments, type Href } from 'expo-router';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import {
  initialWindowMetrics,
  SafeAreaProvider,
  SafeAreaView,
} from 'react-native-safe-area-context';
import { appFonts } from '@/components/fonts';
import { GUEST } from '@/components/data/database';
import HamburgerMenu from '@/components/HamburgerMenu';
import { useBackToHome } from '@/components/launch/useBackToHome';
import { useHeldLink } from '@/components/launch/useHeldLink';
import { useHideSplash } from '@/components/launch/useHideSplash';
import { AccountNudge } from '@/components/session/AccountNudge';
import type { SavedLaunch } from '@/components/session/savedLaunch';
import {
  followFirebase,
  loadSession,
  useSession,
} from '@/components/session/session';
import {
  homeFor,
  openScreens,
  pathTo,
  type HomeRoute,
} from '@/components/session/stage';
import { ThemeProvider, useTheme } from '@/components/ThemeContext';
import { useIsTimerKnown, useTimerOf } from '@/components/timer/timer';
import { useTogetherAs } from '@/components/together/session';
import { useInactivityReengagement } from '@/components/useInactivityReengagement';
import { usePushNotifications } from '@/components/usePushNotifications';
import { useTimeInApp } from '@/components/useTimeInApp';

export { LaunchError as ErrorBoundary } from '@/components/launch/LaunchError';

SplashScreen.preventAutoHideAsync().catch(() => {});
SplashScreen.setOptions({ fade: true, duration: 220 });

// Started here rather than in a component, so that it is already on its way
// while React is still setting up.
const savedLaunch = loadSession();

/**
 * The start of the app. The splash stays until everything the first screen
 * needs has been read from the phone and that screen has been drawn, and no
 * longer. Nothing here waits for the network.
 */
export default function RootLayout() {
  const [saved, setSaved] = useState<SavedLaunch | null>(null);
  const [fontsLoaded, fontError] = useFonts(appFonts);

  useEffect(() => {
    let unfollow = () => {};
    let isMounted = true;
    void savedLaunch.then((launch) => {
      if (!isMounted) return;
      setSaved(launch);
      unfollow = followFirebase();
    });
    return () => {
      isMounted = false;
      unfollow();
    };
  }, []);

  if (!saved || !(fontsLoaded || fontError)) return null;

  return (
    <ThemeProvider saved={saved.theme}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <App />
      </SafeAreaProvider>
    </ThemeProvider>
  );
}

function App() {
  const { isDark, colors } = useTheme();
  const segments = useSegments() as string[];
  const session = useSession();
  const { stage, user } = session;

  const screen = segments[0];
  const isLaunched = useHideSplash(!!screen && screen !== 'index');
  const open = openScreens(stage);
  const home = homeFor(stage);

  useStartAgainForNewAccount(user?.uid ?? null, home);
  useBackToHome(screen, home);
  useHeldLink(session, isLaunched);
  usePushNotifications(session, isLaunched);
  const person = user?.uid ?? (stage === 'guest' ? GUEST : null);
  useTimeInApp(person);
  useTimerOf(person);
  useTogetherAs(
    stage === 'ready' ? (user?.email ?? null) : null,
    useIsTimerKnown(),
  );
  useInactivityReengagement(open.app ? user : null, segments.join('/'));

  return (
    <>
      <SafeAreaView
        style={{ flex: 1, backgroundColor: colors.gradientEnd }}
        edges={['bottom']}
      >
        <Stack
          screenOptions={{
            headerShown: false,
            // The first screen is already there when the splash fades.
            animation: isLaunched ? 'slide_from_right' : 'none',
            animationDuration: 220,
            gestureEnabled: true,
            freezeOnBlur: true,
            contentStyle: { backgroundColor: colors.gradientStart },
          }}
        >
          <Stack.Screen name="index" />

          <Stack.Protected guard={open.entry} redirectTo={home}>
            <Stack.Screen name="signin" />
            <Stack.Screen name="signup" />
            <Stack.Screen name="forgot-password" />
          </Stack.Protected>

          <Stack.Protected guard={open.verifyEmail} redirectTo={home}>
            <Stack.Screen name="verify-email" />
          </Stack.Protected>

          <Stack.Protected guard={open.onboarding} redirectTo={home}>
            <Stack.Screen name="onboarding" />
          </Stack.Protected>

          <Stack.Protected guard={open.timer} redirectTo={home}>
            <Stack.Screen name="pomodoro" />
          </Stack.Protected>

          <Stack.Protected guard={open.app} redirectTo={home}>
            <Stack.Screen
              name="(tabs)"
              options={{ animation: isLaunched ? 'fade' : 'none' }}
            />
            <Stack.Screen name="activeRecall" />
            <Stack.Screen name="spacedRepetition" />
            <Stack.Screen name="spacedRepetitionBlock" />
            <Stack.Screen name="review" />
            <Stack.Screen name="deepWork" />
            <Stack.Screen name="editProfile" />
            <Stack.Screen name="autoStartTimers" />
            <Stack.Screen name="about" />
            <Stack.Screen name="helpSupport" />
            <Stack.Screen name="privacySecurity" />
          </Stack.Protected>
        </Stack>
      </SafeAreaView>
      {open.app && <HamburgerMenu />}
      {stage === 'guest' && screen === 'pomodoro' && <AccountNudge />}
      <StatusBar style={isDark ? 'light' : 'dark'} />
    </>
  );
}

/**
 * Leaves nothing of the previous person in the history. The guards above
 * already close their screens, but the timer is open to everyone and could
 * otherwise stay underneath.
 */
function useStartAgainForNewAccount(uid: string | null, home: HomeRoute) {
  const router = useRouter();
  const previous = useRef(uid);

  useEffect(() => {
    if (previous.current === uid) return;
    previous.current = uid;
    if (!router.canDismiss()) return;
    router.dismissAll();
    router.replace(pathTo(home) as Href);
  }, [uid, home, router]);
}
