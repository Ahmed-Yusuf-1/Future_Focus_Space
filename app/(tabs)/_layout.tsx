/**
 * Tab Navigation Layout Component
 *
 * Minimal layout — tab bar is hidden; navigation is handled by the
 * global HamburgerMenu rendered in the root layout.
 */

import { Tabs } from 'expo-router';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: { display: 'none' },
      }}
    >
      <Tabs.Screen name="main" />
      <Tabs.Screen name="calender" />
      <Tabs.Screen name="profile" />
      <Tabs.Screen name="settings" />
    </Tabs>
  );
}

