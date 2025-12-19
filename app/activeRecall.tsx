import React, {useState} from 'react';
import {Text, View, Image, StyleSheet} from 'react-native';
import { ThreeDButton } from './(tabs)/main';

export default function ActiveRecall(){
    return(
    <View style={styles.container}>
        <Image source={require("../assets/images/background.png")} style={styles.focuslogo} />
    </View>
    );
}

const styles = StyleSheet.create({
    container:{
        flex: 1
    },
    focuslogo: {
    position: 'absolute',
    width: "100%",
    height: "100%",
    opacity: 0.1,
    },
})