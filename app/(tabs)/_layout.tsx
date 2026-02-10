/**
 * Tab Navigation Layout Component
 * 
 * This component defines the bottom tab navigation for the main app interface.
 * It includes:
 * - Custom animated tab icons with spring animations
 * - Four main tabs: Home, Calendar, Profile, and Settings
 * - Safe area handling for different device notches/home indicators
 */

// Icon library for tab bar icons
import { FontAwesome } from '@expo/vector-icons';
// Tab navigator from Expo Router
import {Tabs} from 'expo-router';
// React Native components for UI and animations
import { View, Text, Animated } from 'react-native';
// React hooks
import { useEffect, useRef } from 'react';
// Hook to get safe area insets (notch, home indicator, etc.)
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function TabLayout(){
  // Get device safe area insets to properly position the tab bar
  // This handles devices with notches, home indicators, etc.
  const insets = useSafeAreaInsets();

  /**
   * Custom Tab Icon Component
   * Renders an animated tab icon with label
   * 
   * @param name - FontAwesome icon name
   * @param color - Icon color (active/inactive)
   * @param focused - Whether this tab is currently selected
   * @param title - Text label displayed below the icon
   */
  const TabIcon = ({ name, color, focused, title }: { name: React.ComponentProps<typeof FontAwesome>['name']; color: string; focused: boolean, title: string }) => {

    // Animated value for controlling icon animations (0 = inactive, 1 = active)
    const animation = useRef(new Animated.Value(0)).current;
    
    // Scale interpolation: inactive = 1x, active = 1.2x (20% larger)
    const scale = animation.interpolate({
      inputRange: [0, 1],
      outputRange: [1, 1.2]
    });

    // Background color interpolation: transparent when inactive, light teal when active
    const backgroundColor = animation.interpolate({
      inputRange: [0, 1],
      outputRange: ['transparent', '#0ab5d315']  // 15% opacity teal
    });

    /**
     * Tab Focus Animation Effect
     * Triggers a spring animation when tab focus changes
     * Uses spring for a natural, bouncy feel
     */
    useEffect(() => {
      Animated.spring(animation, {
        toValue: focused ? 1 : 0,  // Animate to 1 when focused, 0 when not
        friction: 4,               // Controls bounciness (lower = more bouncy)
        useNativeDriver: false,    // Required false for backgroundColor animation
      }).start();
    }, [focused, animation]);

    // Render the animated tab icon container with icon and label
    return(
      <Animated.View style={{
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: backgroundColor,  // Animated background color
        borderRadius: 25,                  // Rounded pill shape
        height: 40,
        width: 70,
        transform: [{scale: scale}]        // Animated scale transform
      }}>
        {/* Tab icon */}
        <FontAwesome name={name} size={21} color={color} />
        {/* Tab label - teal when focused, black when inactive */}
        <Text style={{fontSize: 10, color: focused ? '#0ab5d3ff': 'black'}}>{title}</Text>
      </Animated.View>
    )
  }

  /**
   * Tab Navigator Configuration
   * 
   * Screen options:
   * - No headers (custom UI in each screen)
   * - Teal active color, black inactive color
   * - Labels hidden (custom TabIcon handles labels)
   * - Dynamic height based on safe area insets
   */
  return(
    <Tabs screenOptions={{
      headerShown: false,                    // Hide default headers
      tabBarActiveTintColor: '#0ab5d3ff',    // Teal color for active tab
      tabBarInactiveTintColor: 'black',      // Black color for inactive tabs
      tabBarShowLabel: false,                // Hide default labels (using custom TabIcon)
      tabBarStyle: {
        display: 'none',                     // Hidden for now
        height: 60 + insets.bottom,          // Base height + safe area for home indicator
        paddingTop: 8,
        paddingBottom: insets.bottom         // Padding for home indicator area
      },
     }}>
      {/* Home Tab - Main dashboard/landing screen */}
      <Tabs.Screen
          name="main"
          options={{ 
            tabBarIcon: ({color, focused}) => <TabIcon name="home" color={color} focused={focused} title='Home'/>
          }}/>
      {/* Calendar Tab - Schedule and task management */}
      <Tabs.Screen
          name="calender"
          options={{ 
            title:"Calender",
            tabBarIcon: ({color, focused}) => <TabIcon name="calendar" color={color} focused={focused} title='Calendar'/>
          }}/>
      {/* Profile Tab - User profile and stats */}
      <Tabs.Screen
          name="profile"
          options={{ 
            title:"Profile",
            tabBarIcon: ({color, focused}) => <TabIcon name="user" color={color} focused={focused} title='Profile'/>
          }}/>
      {/* Settings Tab - App configuration and preferences */}
      <Tabs.Screen
          name="settings"
          options={{ 
            title:"Settings",
            tabBarIcon: ({color, focused}) => <TabIcon name="cog" color={color} focused={focused} title='Setting'/>
          }}/>
    </Tabs>
  )
};

