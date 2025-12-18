import React from 'react';
import { FontAwesome } from '@expo/vector-icons';
import { View, Text, StyleSheet, TouchableOpacity, Dimensions, Image } from 'react-native';

export default function Main() {
    return (
        <View style={styles.container}>
            <Text style={styles.text}>Study Methods</Text>
            <View style={styles.buttoncontainer}>
            <View>
            <TouchableOpacity style={styles.button}>
            <Text style={styles.buttontext}>Active Recall</Text>
            </TouchableOpacity>
            </View>
            <View>
            <TouchableOpacity style={styles.button}>
            <Text style={styles.buttontext}>Pomodoro</Text>
            </TouchableOpacity>
            </View>
            <View>
            <TouchableOpacity style={styles.button}>
            <Text style={styles.buttontext}>Space Repetition</Text>
            </TouchableOpacity>
            </View>
            <View>
            <TouchableOpacity style={styles.button}>
            <Text style={styles.buttontext}>Chat with AI</Text>
            </TouchableOpacity>
            </View>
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
        backgroundColor: '#44cae2ff',
        borderWidth: 0.5,
        borderRadius: 10,
        borderColor: 'black',
        justifyContent: 'center',
        alignItems: 'center',
        width: 200,
        height: 45
    }
});