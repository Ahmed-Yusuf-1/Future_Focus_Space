import { FontAwesome } from '@expo/vector-icons';
import {Tabs} from 'expo-router';
import { View, Text, Animated } from 'react-native';
import { useEffect, useRef } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function TabLayout(){
  const insets = useSafeAreaInsets();

  const TabIcon = ({ name, color, focused, title }: { name: React.ComponentProps<typeof FontAwesome>['name']; color: string; focused: boolean, title: string }) => {

    const animation = useRef(new Animated.Value(0)).current;
    const scale = animation.interpolate({
      inputRange: [0, 1],
      outputRange: [1, 1.2]
    });

    const backgroundColor = animation.interpolate({
      inputRange: [0, 1],
      outputRange: ['transparent', '#0ab5d315'] 
    });

    useEffect(() => {
      Animated.spring(animation, {
        toValue: focused ? 1 : 0,
        friction: 4,
        useNativeDriver: false,
      }).start();
    }, [focused, animation]);

    return(
      <Animated.View style={{
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: backgroundColor,
        borderRadius: 25,
        height: 40,
        width: 70,
        transform: [{scale: scale}]
      }}>
        <FontAwesome name={name} size={21} color={color} />
        <Text style={{fontSize: 10, color: focused ? '#0ab5d3ff': 'black'}}>{title}</Text>
        

      </Animated.View>
    )
  }

  return(
    <Tabs screenOptions={{headerShown: false, tabBarActiveTintColor: '#0ab5d3ff',  tabBarInactiveTintColor: 'black', tabBarShowLabel: false,
      tabBarStyle: {
        height: 60 + insets.bottom,
        paddingTop: 8,
        paddingBottom: insets.bottom
      },
      
     }}>
      <Tabs.Screen
          name="main"
          options={{ 
            tabBarIcon: ({color, focused}) => <TabIcon name="home" color={color} focused={focused} title='Home'/>
          }}/>
          <Tabs.Screen
          name="calender"
          options={{ 
            title:"Calender",
            tabBarIcon: ({color, focused}) => <TabIcon name="calendar" color={color} focused={focused} title='Calendar'/>
          }}/>
          <Tabs.Screen
          name="profile"
          options={{ 
            title:"Profile",
            tabBarIcon: ({color, focused}) => <TabIcon name="user" color={color} focused={focused} title='Profile'/>
          }}/>
          <Tabs.Screen
          name="settings"
          options={{ 
            title:"Settings",
            tabBarIcon: ({color, focused}) => <TabIcon name="cog" color={color} focused={focused} title='Setting'/>
          }}/>
    </Tabs>
  )
};

