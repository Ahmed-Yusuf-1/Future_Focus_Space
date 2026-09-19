/**
 * HamburgerMenu – Global side drawer component
 *
 * Slides in from the RIGHT side, covering 70% of the screen width
 * and full height. Available on all authenticated screens.
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  Animated,
  StyleSheet,
  Dimensions,
} from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { useRouter, useSegments } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  useFonts,
  PlayfairDisplay_400Regular_Italic,
} from '@expo-google-fonts/playfair-display';
import { useTheme } from './ThemeContext';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const DRAWER_WIDTH = SCREEN_WIDTH * 0.7;

/** Darker shade of organicTheme.dark (#2C3E50) */
const DRAWER_BG = '#1B2631';

const MENU_ITEMS: {
  name: string;
  route: string;
  icon: React.ComponentProps<typeof FontAwesome>['name'];
}[] = [
  { name: 'Home', route: '/(tabs)/main', icon: 'home' },
  { name: 'Calendar', route: '/(tabs)/calender', icon: 'calendar' },
  { name: 'Profile', route: '/(tabs)/profile', icon: 'user' },
  { name: 'Settings', route: '/(tabs)/settings', icon: 'cog' },
];

export default function HamburgerMenu() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const segments = useSegments();
  const [menuOpen, setMenuOpen] = useState(false);
  const { colors } = useTheme();

  const slideAnim = useRef(new Animated.Value(0)).current;

  // Load the Playfair font for menu items
  const [fontsLoaded] = useFonts({
    PlayfairDisplay_400Regular_Italic,
  });

  // Determine active screen from route segments
  const activeRoute = segments[segments.length - 1] || 'main';

  useEffect(() => {
    Animated.spring(slideAnim, {
      toValue: menuOpen ? 1 : 0,
      friction: 9,
      tension: 55,
      useNativeDriver: true,
    }).start();
  }, [menuOpen, slideAnim]);

  // Drawer slides from +DRAWER_WIDTH (off-screen right) to 0
  const drawerTranslateX = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [DRAWER_WIDTH, 0],
  });

  const overlayOpacity = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.5],
  });

  const handleNavigate = (route: string) => {
    setMenuOpen(false);
    router.replace(route as any);
  };

  // Don't render anything until font is ready
  if (!fontsLoaded) return null;

  return (
    <>
      {/* Hamburger button — top right with rounded border */}
      <Pressable
        onPress={() => setMenuOpen((prev) => !prev)}
        style={[styles.hamburgerBtn, { top: insets.top + 10, backgroundColor: colors.hamburgerBg, borderColor: colors.hamburgerBorder }]}
      >
        <FontAwesome
          name={menuOpen ? 'times' : 'bars'}
          size={20}
          color={colors.hamburgerIcon}
        />
      </Pressable>

      {/* Dark overlay — tapping closes the drawer */}
      <Animated.View
        pointerEvents={menuOpen ? 'auto' : 'none'}
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: '#000', opacity: overlayOpacity, zIndex: 101 },
        ]}
      >
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => setMenuOpen(false)}
        />
      </Animated.View>

      {/* Side drawer — slides from right, 70% width, full height */}
      <Animated.View
        style={[
          styles.drawer,
          {
            width: DRAWER_WIDTH,
            paddingTop: insets.top + 24,
            paddingBottom: insets.bottom + 20,
            transform: [{ translateX: drawerTranslateX }],
            backgroundColor: colors.drawerBg,
          },
        ]}
      >
        {/* Close button at top of drawer */}
        <View style={styles.drawerTopRow}>
          <Pressable
            onPress={() => setMenuOpen(false)}
            style={styles.closeBtn}
          >
            <FontAwesome name="times" size={22} color="#FFFFFF" />
          </Pressable>
        </View>

        {/* Menu items */}
        <View style={styles.menuList}>
          {MENU_ITEMS.map((item) => {
            const isActive = activeRoute === item.route.split('/').pop();
            return (
              <Pressable
                key={item.route}
                onPress={() => handleNavigate(item.route)}
                style={[styles.menuItem, isActive && styles.menuItemActive]}
              >
                <FontAwesome
                  name={item.icon}
                  size={20}
                  color={isActive ? '#0ab5d3' : '#FFFFFF'}
                  style={{ width: 28, textAlign: 'center' }}
                />
                <Text
                  style={[
                    styles.menuItemText,
                    isActive && styles.menuItemTextActive,
                  ]}
                >
                  {item.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  hamburgerBtn: {
    position: 'absolute',
    right: 16,
    zIndex: 100,
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 0.5,
    borderColor: '#2C3E50',
    backgroundColor: '#f3eed4',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  drawer: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    zIndex: 102,
    backgroundColor: DRAWER_BG,
    paddingHorizontal: 20,
    elevation: 16,
    shadowColor: '#000',
    shadowOffset: { width: -4, height: 0 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
  },
  drawerTopRow: {
    alignItems: 'flex-end',
    marginBottom: 32,
  },
  closeBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuList: {
    flex: 1,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginVertical: 3,
  },
  menuItemActive: {
    backgroundColor: 'rgba(10,181,211,0.15)',
  },
  menuItemText: {
    fontSize: 20,
    color: '#FFFFFF',
    marginLeft: 16,
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
  },
  menuItemTextActive: {
    color: '#0ab5d3',
  },
});
