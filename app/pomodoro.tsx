import {View, Text, StyleSheet, Image} from 'react-native'

export default function Pomodoro(){

    return(
        <View style={{ flex: 1, backgroundColor: 'white' }}>
            <Image source={require("../assets/images/pomodoro.jpg")} style={styles.focuslogo} />

            <Text>
                Hello Pomodoro
            </Text>
        </View>
    )
};

const styles = StyleSheet.create({

    focuslogo: {
    position: 'absolute',
    width: "100%",
    height: "100%",
    opacity: .05,
    },
});