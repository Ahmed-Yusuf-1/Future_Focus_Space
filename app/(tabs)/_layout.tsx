/**
 * Tab Navigation Layout Component
 * 
 * Uses a hamburger menu in the top-right corner instead of bottom tabs.
 * The menu toggles open/close on press and lists all navigable pages.
 */

import { FontAwesome } from '@expo/vector-icons';
import { Tabs, useRouter, useSegments } from 'expo-router';
import { View, Text, Pressable, Animated, StyleSheet, Dimensions } from 'react-native';
import { useEffect, useRef, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Menu items definition */
const MENU_ITEMS: { name: string; route: string; icon: React.ComponentProps<typeof FontAwesome>['name'] }[] = [
  { name: 'Home', route: '/(tabs)/main', icon: 'home' },
  { name: 'Calendar', route: '/(tabs)/calender', icon: 'calendar' },
  { name: 'Profile', route: '/(tabs)/profile', icon: 'user' },
  { name: 'Settings', route: '/(tabs)/settings', icon: 'cog' },
];

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const segments = useSegments();
  const [menuOpen, setMenuOpen] = useState(false);

  // Animation for menu slide/fade
  const menuAnim = useRef(new Animated.Value(0)).current;

  // Determine which tab is currently active
  const activeRoute = segments[segments.length - 1] || 'main';

  useEffect(() => {
    Animated.spring(menuAnim, {
      toValue: menuOpen ? 1 : 0,
      friction: 8,
      tension: 65,
      useNativeDriver: true,
    }).start();
  }, [menuOpen]);

  const menuTranslateY = menuAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-20, 0],
  });

  const menuOpacity = menuAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  const menuScale = menuAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.85, 1],
  });

  const handleNavigate = (route: string) => {
    setMenuOpen(false);
    router.replace(route as any);
  };

  return (
    <View style={{ flex: 1 }}>
      {/* Tab navigator with hidden tab bar — keeps Expo Router file routing working */}
      <Tabs screenOptions={{
        headerShown: false,
        tabBarStyle: { display: 'none' },
      }}>
        <Tabs.Screen name="main" />
        <Tabs.Screen name="calender" />
        <Tabs.Screen name="profile" />
        <Tabs.Screen name="settings" />
      </Tabs>

      {/* Overlay to close menu when tapping outside */}
      {menuOpen && (
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => setMenuOpen(false)}
        />
      )}

      {/* Hamburger button — top right with rounded border */}
      <Pressable
        onPress={() => setMenuOpen((prev) => !prev)}
        style={[
          styles.hamburgerBtn,
          { top: insets.top + 10 },
        ]}
      >
        <FontAwesome
          name={menuOpen ? 'times' : 'bars'}
          size={20}
          color="#2C3E50"
        />
      </Pressable>

      {/* Dropdown menu */}
      {menuOpen && (
        <Animated.View
          style={[
            styles.menuContainer,
            {
              top: insets.top + 60,
              opacity: menuOpacity,
              transform: [
                { translateY: menuTranslateY },
                { scale: menuScale },
              ],
            },
          ]}
        >
          {MENU_ITEMS.map((item) => {
            const isActive = activeRoute === item.route.split('/').pop();
            return (
              <Pressable
                key={item.route}
                onPress={() => handleNavigate(item.route)}
                style={[
                  styles.menuItem,
                  isActive && styles.menuItemActive,
                ]}
              >
                <FontAwesome
                  name={item.icon}
                  size={18}
                  color={isActive ? '#0ab5d3' : '#2C3E50'}
                  style={{ width: 24, textAlign: 'center' }}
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
        </Animated.View>
      )}
    </View>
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
    borderWidth: .5,
    borderColor: '#2C3E50',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  menuContainer: {
    position: 'absolute',
    right: 16,
    zIndex: 99,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 4,
    minWidth: 180,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    borderWidth: .5,
    borderColor: '#E0E0E0',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
    marginVertical: 2,
  },
  menuItemActive: {
    backgroundColor: '#0ab5d315',
  },
  menuItemText: {
    fontSize: 15,
    color: '#2C3E50',
    marginLeft: 14,
    fontWeight: '500',
  },
  menuItemTextActive: {
    color: '#0ab5d3',
    fontWeight: '700',
  },
});

