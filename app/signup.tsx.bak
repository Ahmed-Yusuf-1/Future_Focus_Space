import {router} from 'expo-router';
import {useState} from 'react';
import { FontAwesome } from '@expo/vector-icons';
import {View, Text, StyleSheet, Image, TextInput, KeyboardAvoidingView, Platform, TouchableWithoutFeedback, Keyboard, ScrollView, ActivityIndicator} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {auth, db} from '../firebase/firebaseConfig';
import { createUserWithEmailAndPassword, updateProfile, UserCredential } from 'firebase/auth';
import { emailregex, passwordregex } from '@/components/regex';
import { ThreeDButton } from './(tabs)/main';
import { doc, setDoc } from 'firebase/firestore';


export default function SignUp(){

    const [password, setPassword] = useState<string>("");
    const [email, setEmail] = useState<string>("");
    const [name, setName] = useState<string>("");
    const [error, setError] = useState("");
    const [loading, setLoading] = useState(false);

    const handleSignUp = async () => {
      Keyboard.dismiss();
        if (!email || !emailregex.test(email)){
          setError("Email is Incorrect, Check Your Credentials.");
          return;
        }
        if(!password){
          setError("Password is Incorrect, Check Your Credentials.")
          return;
        }
        else if(password.length < 8){
          setError("Password must be of at least length 8")
          return;
        }
        else if(!passwordregex.test(password)){
          setError("Password must contain Special Character, a Number and a Capital")
          return;
        }
      try{
        setLoading(true);
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

          await updateProfile(user, {displayName: name})

          await setDoc(doc(db, "users", user.uid), {
            uid: user.uid,
            email: email,
            displayName: name, 
            createdAt: new Date(),
            pushToken: null, 
        });
        router.replace("/(tabs)/main")
      } catch(err){
        setLoading(false);
        setError("Failed to sign up, perhaps you're email exist already?")
      }
    }
    return(
      <SafeAreaView style={{ flex: 1 }}>
        <Image source={require("../assets/images/background.jpg")} style={styles.focuslogo} />
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={{ flex: 1 }}
        >
          <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
            <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps='handled'>

              <Image source={require("../assets/images/focus.png")} style={styles.focusspace} />
              <Text style={styles.signtext}>Sign up for a new account</Text>
            <View style={styles.textinputcontainer}>

              {error ? <Text style={{color: 'darkred'}}>{error}</Text> : null}
              <View style={styles.username}>
                <FontAwesome name='user' size={17}  style={styles.icons} />
                <TextInput
                  style={styles.input}
                  placeholder="Full Name"
                  placeholderTextColor={'gray'}
                  value={name}
                  onChangeText={setName}
                />
              </View>


          <View style={styles.firstinputcontainer}>
              <FontAwesome name='envelope' size={13}   style={styles.icons}/>
            <TextInput
              style={styles.input}
              placeholder="Email"
              placeholderTextColor={'gray'}
              value={email}
              onChangeText={setEmail}
            />
            </View>
            <View style={styles.secondinputcontainer}>
              <FontAwesome name='lock' size={17}  style={styles.icons} />
            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor={'gray'}
              value={password}
              onChangeText={setPassword}
              secureTextEntry={true}
            />
            </View>
            </View>
            <View style={styles.signcontainer}>
            <View style={styles.buttoncontainer}>
              {loading ? (
                <ActivityIndicator size={'large'} color={'black'}/>
              ) : (
                <ThreeDButton title="Sign Up" onPress={handleSignUp} style={{width: 180, height: 40}} borderRadius={25}>
            </ThreeDButton>
              )}

            </View>
            </View>
          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
      </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container:{
        flexGrow: 1,
        alignItems: "center",
        justifyContent: 'flex-start',
        gap: 25
    },
     signtext: {
    fontSize: 30,
    fontWeight: "bold",
    fontFamily: "arial",
    textAlign: "center",
     },
     textinputcontainer:{
        width: '70%',
        gap: 10,
     },
     input: {
    backgroundColor: "white",
    borderRadius: 9,
    width: "90%",
    color: 'black'
  },
  firstinputcontainer:{
        flexDirection: 'row',
        borderWidth: 0.7,
        borderColor: "black",
        alignItems: 'center',
        borderRadius: 10,
        backgroundColor: 'white',
        gap: 2,
  },
  secondinputcontainer:{
        flexDirection: 'row',
        borderWidth: 0.7,
        borderColor: "black",
        alignItems: 'center',
        borderRadius: 10,
        backgroundColor: 'white'
  },
  icons:{
    marginLeft: 8
  },
  button: {
    backgroundColor: "#007582ff",
    borderRadius: 14,
    width: '100%',
    alignItems: "center",
    borderColor: "#363636ff",
    justifyContent: 'center',
    height: "100%",
  },
  signin: {
    color: "white",
    fontWeight: "bold",
    fontSize: 20,
  },
  buttoncontainer:{
    flexDirection: 'row',
    gap: 59
  },

  signcontainer:{
    gap: 25,
    justifyContent: 'center',
    alignItems: 'center',
    width: "40%",
    height: "5%"
  },
  nameinput:{
    flexDirection: 'row',
    gap: 10,
  },
  username:{
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 0.7,
    borderColor: "black",
    borderRadius: 10,
    backgroundColor: 'white',
    width: '100%',
    resizeMode: 'contain',

  },
  focuslogo: {
    position: 'absolute',
    width: "100%",
    height: "100%",
    opacity: 0.05,
    },
    focusspace: {
    width: '80%',
    height: '40%',
    resizeMode: 'contain',
    opacity: .85,
  }

})