import React from 'react';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import AntDesign from '@expo/vector-icons/AntDesign';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Image } from 'react-native';

export default function Main() {
    return (
        <View style={styles.container}>
            <Text style={styles.text}>Study Methods</Text>
            <View style={styles.buttoncontainer}>
             
            <TouchableOpacity style={styles.button}>
                <MaterialCommunityIcons name="brain" size={24} color="black" />
            <Text style={styles.buttontext}>Active Recall</Text>
            </TouchableOpacity>
            
            <TouchableOpacity style={styles.button}>
                <AntDesign name="field-time" size={24} color="black" />
            <Text style={styles.buttontext}>Pomodoro</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.button}>
                <MaterialIcons name="event-repeat" size={24} color="black" />
            <Text style={styles.buttontext}>Space Repetition</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.button}>
                <MaterialIcons name="speaker-notes" size={24} color="black" />
            <Text style={styles.buttontext}>Chat with AI</Text>
            </TouchableOpacity>

            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#fff',
        gap: 70
    },
    text: {
        fontSize: 30,
        fontWeight: 'bold',
    },
    buttoncontainer: {
        gap: 30
    },
    buttontext: {
        fontSize: 20,

    },
    button: {
        flexDirection: 'row',
        backgroundColor: '#44cae2ff',
        borderWidth: 0.5,
        borderRadius: 10,
        borderColor: 'black',
        alignItems: 'center',
        justifyContent: 'center',
        width: 200,
        height: 45,
        gap: 10,
    },
    buttoncontain: {
    }
});