import { FontAwesome } from '@expo/vector-icons';
import {Tabs} from 'expo-router';
import { View, Text, Animated } from 'react-native';
import { useEffect, useRef } from 'react';

export default function TabLayout(){

  const TabIcon = ({ name, color, focused, title }: { name: React.ComponentProps<typeof FontAwesome>['name']; color: string; focused: boolean, title: string }) => {

    const scaleValue = useRef(new Animated.Value(1)).current;

    useEffect(() => {
      Animated.spring(scaleValue, {
        toValue: focused ? 1.15 : 1,
        friction: 4,
        useNativeDriver: true,
      }).start();
    }, [focused, scaleValue]);

    return(
      <Animated.View style={{
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: focused ? '#0ab5d31a' : 'transparent',
        borderRadius: 25,
        height: 40,
        width: 70,
        transform: [{scale: scaleValue}]
      }}>
        <FontAwesome name={name} size={22} color={color} />
        <Text style={{fontSize: 10, color: focused ? '#0ab5d3ff': 'black'}}>{title}</Text>
        

      </Animated.View>
    )
  }

  return(
    <Tabs screenOptions={{headerShown: false, tabBarActiveTintColor: '#0ab5d3ff',  tabBarInactiveTintColor: 'black', tabBarShowLabel: false,
      tabBarStyle: {
        height: '7%',
        paddingTop: 8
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

