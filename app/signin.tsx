import { View, Text, TextInput, StyleSheet, ActivityIndicator, ScrollView, KeyboardAvoidingView, Platform, TouchableWithoutFeedback, Keyboard, Pressable } from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';
import { signInWithEmailAndPassword, GoogleAuthProvider, signInWithCredential, signOut, getAdditionalUserInfo, sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../firebase/firebaseConfig';
import { emailregex, passwordregex } from '@/components/regex';
import { LinearGradient } from 'expo-linear-gradient';
import { OrganicCard, organicTheme } from '@/components/OrganicCard';
import { FocusSpaceLogo } from '../components/FocusSpaceLogo';
import { useTheme } from '../components/ThemeContext';
import { GoogleAuthButton } from '@/components/GoogleAuthButton';
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import { useIsFocused } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const GOOGLE_WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;

GoogleSignin.configure({
  // Firebase requires a Web Client ID to mint an idToken accepted by Firebase Auth.
  webClientId: GOOGLE_WEB_CLIENT_ID,
});

/**
 * Sign-in screen.
 *
 * Provides:
 * - Email/password authentication.
 * - Google OAuth sign-in.
 * - Navigation to sign-up or guest/main flow.
 */


export default function Signin() {
  const [password, setPassword] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { isDark, colors } = useTheme();
  const isFocused = useIsFocused();



 const handleGoogleSignIn = async () => {
   let googleAuthSucceeded = false;
    try {
      setLoading(true); // Optional: if you want your button spinner to trigger

      if (!GOOGLE_WEB_CLIENT_ID) {
        throw new Error('Missing EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID in build environment.');
      }
      
      // Ensure Google Play Services are available
      await GoogleSignin.hasPlayServices();
      
      // Prompt the native Google login modal
      const userInfo = await GoogleSignin.signIn();

      const responseIdToken = (userInfo as any)?.data?.idToken ?? (userInfo as any)?.idToken;
      const tokens = !responseIdToken ? await GoogleSignin.getTokens() : null;
      const idToken = responseIdToken ?? tokens?.idToken;
      
      // Extract the ID token and pass it to Firebase
      if (idToken) {
        const credential = GoogleAuthProvider.credential(idToken);
        const userCredential = await signInWithCredential(auth, credential);
        const additionalInfo = getAdditionalUserInfo(userCredential);

        if (additionalInfo?.isNewUser) {
          await AsyncStorage.setItem(`forceOnboarding:${userCredential.user.uid}`, '1');
        }

        // Root layout auth guard decides onboarding/main destination.
        googleAuthSucceeded = true;
      } else {
        throw new Error('Google sign-in returned no idToken.');
      }
    } catch (error: any) {
      console.error('Google Sign-In Error:', error);
      if (error?.code === statusCodes.SIGN_IN_CANCELLED) {
        setError('Google sign-in was cancelled.');
      } else if (error?.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        setError('Google Play Services is unavailable or outdated on this device.');
      } else if (error?.code === statusCodes.IN_PROGRESS) {
        setError('Google sign-in is already in progress. Please wait.');
      } else if (error?.code === '10' || error?.message?.includes('DEVELOPER_ERROR')) {
        setError('Google Sign-In setup mismatch detected. Add your Play App Signing SHA-1/SHA-256 to Firebase and download a fresh google-services.json.');
      } else {
        setError('Failed to sign in with Google. Check Google/Firebase client ID and Play signing SHA setup.');
      }
    } finally {
      if (!googleAuthSucceeded && !auth.currentUser) {
        setLoading(false);
      }
    }
  };

  // Opens app in guest mode by ensuring no authenticated user remains.
  const handleguest = async () => {
    await signOut(auth);
    router.replace('/(tabs)/main');
  };

  const handlesignup = () => {
    router.push('/signup');
  };

  // Triggers the Firebase password reset email
  const handleForgotPassword = async () => {
    Keyboard.dismiss();
    setSuccessMessage("");
    // First, check if they actually typed an email before hitting "Forgot Password"
    if (!email || !emailregex.test(email)) {
      setError("Please enter your valid email address above to reset your password.");
      return;
    }
    
    try {
      setLoading(true);
      await sendPasswordResetEmail(auth, email);
      setLoading(false);
      setError(""); // Clear any previous errors
      setSuccessMessage("Check your inbox. A password reset link has been sent to your email.");
    } catch (err) {
      setLoading(false);
      setSuccessMessage("");
      setError("Failed to send reset email. Make sure your email is correct.");
    }
  };

  // Runs local validation before attempting Firebase email/password auth.
  const handlesignin = async () => {
    Keyboard.dismiss();
    setSuccessMessage("");
    if (!email || !emailregex.test(email)) {
      setError("Email is Incorrect, Check Your Credentials.");
      return;
    }
    if (!password) {
      setError("Password is Incorrect, Check Your Credentials.");
      return;
    } else if (password.length < 8) {
      setError("Password must be of length 8");
      return;
    } else if (!passwordregex.test(password)) {
      setError("Password Must Contain Special Character, a Number and a Capital Letter");
      return;
    }
    try {
      setLoading(true);
      await signInWithEmailAndPassword(auth, email, password);
      // Root layout auth guard decides onboarding/main destination.
    } catch (err) {
      setLoading(false);
      setError("Failed to Sign in, Check your credentials.");
    }
  };

  return (
    <LinearGradient
      colors={[colors.gradientStart, colors.gradientEnd]}
      style={styles.container}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'padding'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            {/* Logo with beat animation - zIndex 0 so animation stays behind */}
            <View style={{ alignItems: 'center', justifyContent: 'flex-start', zIndex: 0 }}>
              <FocusSpaceLogo animationScale={1.85} fontScale={0.24} isActive={isFocused} />
            </View>
          
            

            {/* Header - zIndex 1 to stay above animation */}
            <View style={[styles.headerSection, { zIndex: 1 }]}>
              <Text style={[styles.heroSubtitle, { color: colors.text }]}>
                Sign in to continue your learning journey.
              </Text>
            </View>

            {/* Error message */}
            {error ? (
              <View style={[styles.errorContainer, { zIndex: 1 }, isDark && { backgroundColor: 'rgba(192, 57, 43, 0.15)', borderColor: 'rgba(192, 57, 43, 0.3)' }]}>
                <Text style={[styles.errorText, isDark && { color: '#E74C3C' }]}>{error}</Text>
              </View>
            ) : null}

            {/* Success message */}
            {successMessage ? (
              <View style={[styles.successContainer, { zIndex: 1 }, isDark && { backgroundColor: 'rgba(39, 174, 96, 0.2)', borderColor: 'rgba(39, 174, 96, 0.45)' }]}>
                <Text style={[styles.successText, isDark && { color: '#7DFFB3' }]}>{successMessage}</Text>
              </View>
            ) : null}

            {/* Input fields */}
            <View style={[styles.inputSection, { zIndex: 1 }]}>
              <View style={[styles.inputContainer, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
                <FontAwesome name="envelope" size={14} color={colors.text} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="Email"
                  placeholderTextColor={colors.placeholder}
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
              </View>

              <View style={[styles.inputContainer, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
                <FontAwesome name="lock" size={17} color={colors.text} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="Password"
                  placeholderTextColor={colors.placeholder}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={true}
                />
              </View>
            </View>

            {/* Sign In Button */}
            <View style={[styles.buttonSection, { zIndex: 1 }]}>
              {loading ? (
                <ActivityIndicator size="large" color={colors.text} />
              ) : (
                <>
                  <OrganicCard
                    title="Sign In"
                    onPress={handlesignin}
                    color={isDark ? '#4A5568' : organicTheme.charcoal}
                    textColor={isDark ? colors.text : organicTheme.bone}
                    height={50}
                    borderRadius={25}
                    fontSize={20}
                    showArrow={false}
                    paddingVertical={0}
                  />
                  
                </>
              )}
            </View>

            {/* Sign Up Link */}
            <View style={[styles.footerSection, { zIndex: 1 }]}>
              <Text style={[styles.footerText, { color: colors.text }]}>
                Don't have an account?
              </Text>
              <Pressable onPress={handlesignup}>
                <Text style={[styles.footerLink, { color: colors.text }]}>  Sign Up</Text>
              </Pressable>
            </View>

            <GoogleAuthButton
                    onPress={handleGoogleSignIn}
                    label="Continue with Google"
                    disabled={loading}
                  />


          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>

      <View style={styles.forgotPasswordRow}>
        <Text style={[styles.footerText, { color: colors.text }]}>Forgot Password?</Text>
        <Pressable onPress={handleForgotPassword}>
          <Text style={[styles.footerLink, { color: colors.text }]}> Reset here</Text>
        </Pressable>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent:'center',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 28,
    paddingBottom: 30,
    paddingTop: 60,
    justifyContent: 'center',
  },
  focusspace: {
    width: '70%',
    height: 180,
    resizeMode: 'contain',
    opacity: 0.85,
    alignSelf: 'center',
    marginTop: 40,
  },
  headerSection: {
    marginBottom: 30,
    alignItems: 'center'
  },
  heroTitle: {
    fontSize: 42,
    fontFamily: 'PlayfairDisplay_400Regular',
    color: organicTheme.dark,
    lineHeight: 48,
  },
  heroTitleItalic: {
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    fontSize: 50,
  },
  heroSubtitle: {
    fontSize: 18,
    fontFamily: 'Lato_400Regular',
    color: 'black',
    marginTop: 12,
    lineHeight: 24,
  },
  errorContainer: {
    backgroundColor: 'rgba(192, 57, 43, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(192, 57, 43, 0.2)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginBottom: 16,
  },
  errorText: {
    color: '#922B21',
    fontFamily: 'Lato_400Regular',
    fontSize: 13,
  },
  successContainer: {
    backgroundColor: 'rgba(39, 174, 96, 0.1)',
    borderWidth: 1,
    borderColor: 'rgba(39, 174, 96, 0.3)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginBottom: 16,
  },
  successText: {
    color: '#1E8449',
    fontFamily: 'Lato_400Regular',
    fontSize: 13,
  },
  inputSection: {
    gap: 10,
    marginBottom: 28,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderWidth: 1,
    borderColor: 'rgba(44, 62, 80, 0.12)',
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 48,
  },
  inputIcon: {
    marginRight: 10,
  },
  input: {
    flex: 1,
    fontFamily: 'Lato_400Regular',
    fontSize: 15,
    color: organicTheme.dark,
  },
  buttonSection: {
    gap: 10,
    marginBottom: 30,
  },
  footerSection: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
  },
  footerText: {
    fontFamily: 'Lato_400Regular',
    fontSize: 17,
    color: 'black',
    opacity: 0.8,
  },
  footerLink: {
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    fontSize: 16,
    color: organicTheme.dark,
    textDecorationLine: 'underline',
  },
  guestButton: {
    alignSelf: 'center',
    borderWidth: 1,
    borderColor: 'rgba(44, 62, 80, 0.15)',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 50,
  },
  guestText: {
    fontFamily: 'Lato_400Regular',
    fontSize: 13,
    color: organicTheme.dark,
    opacity: 0.5,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  forgotPasswordRow: {
    position: 'absolute',
    bottom: 30,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
});
