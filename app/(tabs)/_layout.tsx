/**
 * Tab Navigation Layout Component
 *
 * Minimal layout — tab bar is hidden; navigation is handled by the
 * global HamburgerMenu rendered in the root layout.
 */

import { Tabs } from 'expo-router';
import { useTheme } from '@/components/ThemeContext';

export default function TabLayout() {
  const { colors } = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        lazy: false,
        tabBarStyle: { display: 'none' },
        sceneStyle: { backgroundColor: colors.gradientStart },
        animation: 'fade',
      }}
    >
      <Tabs.Screen name="main" />
      <Tabs.Screen name="calender" />
      <Tabs.Screen name="profile" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}

