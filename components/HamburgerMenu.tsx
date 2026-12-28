import { useMemo, useRef, useState, type ComponentProps } from 'react';
import {
  Animated,
  Modal,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
} from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { useRouter, useSegments, type Href } from 'expo-router';
import { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from './ThemeContext';

type Page = {
  name: string;
  screen: string;
  icon: ComponentProps<typeof FontAwesome>['name'];
};
const PAGES: Page[] = [
  { name: 'Home', screen: 'main', icon: 'home' },
  { name: 'Calendar', screen: 'calendar', icon: 'calendar' },
  { name: 'Profile', screen: 'profile', icon: 'user' },
  { name: 'Settings', screen: 'settings', icon: 'cog' },
];

/**
 * The menu button of every page, and the menu that slides in from the right.
 * It is a window of its own (`Modal`), so that the back button closes it and a
 * screen reader does not wander off to the page behind it.
 */
export default function HamburgerMenu() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const segments = useSegments() as string[];
  const { colors } = useTheme();
  const wantsLessMotion = useReducedMotion();
  const width = Math.min(useWindowDimensions().width * 0.72, 340);
  const [isShown, setIsShown] = useState(false);
  const isClosing = useRef(false);
  /** How far the menu is open, from 0 to 1. */
  const [openness] = useState(() => new Animated.Value(0));

  const slideIn = () => {
    isClosing.current = false;
    Animated.spring(openness, {
      toValue: 1,
      speed: 16,
      bounciness: 0,
      useNativeDriver: true,
    }).start();
  };

  const show = () => {
    openness.setValue(wantsLessMotion ? 1 : 0);
    isClosing.current = false;
    setIsShown(true);
  };

  const close = () => {
    if (isClosing.current) return;
    isClosing.current = true;
    Animated.timing(openness, {
      toValue: 0,
      duration: wantsLessMotion ? 0 : 180,
      useNativeDriver: true,
    }).start(() => setIsShown(false));
  };

  const goTo = (screen: string) => {
    close();
    if (segments.at(-1) === screen) return;
    const href = `/(tabs)/${screen}` as Href;
    // Goes back to the pages that are already there, or takes the place of a
    // page that a notification opened. Opening them again would leave a second
    // Home, still running, under the first.
    if (segments[0] === '(tabs)') router.navigate(href);
    else router.dismissTo(href);
  };

  return (
    <>
      <Pressable
        onPress={show}
        accessibilityRole="button"
        accessibilityLabel="Menu"
        style={({ pressed }) => [
          styles.button,
          {
            top: insets.top + 10,
            backgroundColor: colors.hamburgerBg,
            borderColor: colors.hamburgerBorder,
          },
          pressed && styles.pressed,
        ]}
      >
        <FontAwesome name="bars" size={20} color={colors.hamburgerIcon} />
      </Pressable>

      <Modal
        visible={isShown}
        transparent
        statusBarTranslucent
        navigationBarTranslucent
        onShow={slideIn}
        onRequestClose={close}
      >
        <StatusBar style="light" />
        <Animated.View style={[styles.shade, { opacity: openness }]}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={close}
            accessible={false}
            importantForAccessibility="no"
          />
        </Animated.View>
        <Drawer
          width={width}
          openness={openness}
          onSwipedAway={close}
          onLetGo={slideIn}
        >
          <Pressable
            onPress={close}
            accessibilityRole="button"
            accessibilityLabel="Close menu"
            style={({ pressed }) => [styles.close, pressed && styles.pressed]}
          >
            <FontAwesome name="times" size={22} color="#F2F0E9" />
          </Pressable>
          {PAGES.map(({ name, screen, icon }) => {
            const isHere = segments.at(-1) === screen;
            const color = isHere ? '#D4E2D4' : '#F2F0E9';
            return (
              <Pressable
                key={screen}
                onPress={() => goTo(screen)}
                accessibilityRole="menuitem"
                accessibilityLabel={name}
                accessibilityState={{ selected: isHere }}
                style={({ pressed }) => [
                  styles.item,
                  isHere && styles.here,
                  pressed && styles.pressed,
                ]}
              >
                <FontAwesome
                  name={icon}
                  size={20}
                  color={color}
                  style={styles.icon}
                />
                <Text style={[styles.name, { color }]}>{name}</Text>
              </Pressable>
            );
          })}
        </Drawer>
      </Modal>
    </>
  );
}

/** The panel itself. It follows a finger that pushes it back to the edge. */
function Drawer({
  width,
  openness,
  onSwipedAway,
  onLetGo,
  children,
}: {
  width: number;
  openness: Animated.Value;
  onSwipedAway: () => void;
  onLetGo: () => void;
  children: React.ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const swipe = useMemo(
    () =>
      PanResponder.create({
        // Without this, a finger on the empty part of the panel is not followed.
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_event, move) =>
          move.dx > 10 && move.dx > 2 * Math.abs(move.dy),
        onPanResponderMove: (_event, move) =>
          openness.setValue(1 - Math.min(1, Math.max(0, move.dx / width))),
        onPanResponderRelease: (_event, move) =>
          move.dx > width / 3 || move.vx > 0.5 ? onSwipedAway() : onLetGo(),
        onPanResponderTerminate: onLetGo,
      }),
    [width, openness, onSwipedAway, onLetGo],
  );

  return (
    <Animated.View
      {...swipe.panHandlers}
      accessibilityViewIsModal
      onAccessibilityEscape={onSwipedAway}
      style={[
        styles.drawer,
        {
          width,
          paddingTop: insets.top + 8,
          paddingBottom: insets.bottom + 20,
          backgroundColor: colors.drawerBg,
          transform: [
            {
              translateX: openness.interpolate({
                inputRange: [0, 1],
                outputRange: [width, 0],
              }),
            },
          ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  button: {
    position: 'absolute',
    right: 16,
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 0.5,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  pressed: { opacity: 0.6 },
  shade: { ...StyleSheet.absoluteFill, backgroundColor: 'rgba(0,0,0,0.5)' },
  drawer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    gap: 6,
  },
  close: {
    alignSelf: 'flex-end',
    width: 48,
    height: 48,
    marginBottom: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  item: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 14,
  },
  here: { backgroundColor: 'rgba(212,226,212,0.14)' },
  icon: { width: 28, textAlign: 'center' },
  name: {
    flexShrink: 1,
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    fontSize: 20,
    includeFontPadding: false,
  },
});
