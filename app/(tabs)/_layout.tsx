import { FontAwesome } from '@expo/vector-icons';
import {Tabs} from 'expo-router';
import { StyleSheet } from 'react-native';

export default function TabLayout(){
  return(
    <Tabs screenOptions={{headerShown: false, tabBarActiveTintColor: '#0ab5d3ff',  tabBarInactiveTintColor: 'black', tabBarInactiveBackgroundColor: 'red',
      tabBarStyle: {
        height: '7%',
        position: 'absolute'
      }
     }}>
      <Tabs.Screen
          name="main"
          options={{ 
            title:"Home",
            tabBarIcon: ({color}) => <FontAwesome name="home" size={20} color={color}/>,
          }}/>
          <Tabs.Screen
          name="calender"
          options={{ 
            title:"Calender",
            tabBarIcon: ({color}) => <FontAwesome name="calendar" size={20} color={color}/>,
          }}/>
          <Tabs.Screen
          name="profile"
          options={{ 
            title:"Profile",
            tabBarIcon: ({color}) => <FontAwesome name="user" size={20} color={color}/>,
          }}/>
          <Tabs.Screen
          name="settings"
          options={{ 
            title:"Settings",
            tabBarIcon: ({color}) => <FontAwesome name="cog" size={20} color={color}/>,
          }}/>
    </Tabs>
  )
};

const styles = StyleSheet.create(
  {
  
  }
)