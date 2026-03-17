import { View, Text, TextInput, Image, StyleSheet, ActivityIndicator, ScrollView, KeyboardAvoidingView, Platform, TouchableWithoutFeedback, Keyboard, Pressable } from 'react-native';
import { useState } from 'react';
import { router } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';
import { auth, db } from '../firebase/firebaseConfig';
import { createUserWithEmailAndPassword, updateProfile, sendEmailVerification } from 'firebase/auth';
import { FirebaseError } from 'firebase/app';
import { emailregex, passwordregex } from '@/components/regex';
import { doc, setDoc } from 'firebase/firestore';
import { LinearGradient } from 'expo-linear-gradient';
import { OrganicCard, organicTheme } from '@/components/OrganicCard';
import { FocusSpaceLogo } from '../components/FocusSpaceLogo';
import { useTheme } from '../components/ThemeContext';
import { useIsFocused } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';

const getSignupErrorMessage = (error: unknown): string => {
  if (!(error instanceof FirebaseError)) {
    return 'Failed to sign up. Please try again.';
  }

  switch (error.code) {
    case 'auth/email-already-in-use':
      return 'This email is already registered. Please sign in instead.';
    case 'auth/invalid-email':
      return 'The email address is invalid.';
    case 'auth/weak-password':
      return 'Password is too weak. Use at least 8 characters.';
    case 'auth/operation-not-allowed':
      return 'Email/password sign-up is disabled in Firebase Auth settings.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    default:
      return 'Failed to sign up. Please try again.';
  }
};

/**
 * Sign-up screen.
 *
 * Responsibilities:
 * - Validate registration inputs.
 * - Create Firebase Auth account.
 * - Initialize matching Firestore user profile document.
 */
export default function SignUp() {
  const [password, setPassword] = useState<string>("");
  const [email, setEmail] = useState<string>("");
  const [name, setName] = useState<string>("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { isDark, colors } = useTheme();
  const isFocused = useIsFocused();

  // Validates user input, creates the account, then stores profile metadata.
  const handleSignUp = async () => {
    Keyboard.dismiss();
    setError('');
    if (!name.trim()) {
      setError("Please enter your full name.");
      return;
    }

    // Sanitize name: only allow letters, spaces, hyphens, and apostrophes
    const nameRegex = /^[a-zA-Z\s'-]{1,50}$/;
    if (!nameRegex.test(name.trim())) {
      setError("Name can only contain letters, spaces, hyphens, and apostrophes (max 50 chars).");
      return;
    }

    if (!email || !emailregex.test(email)) {
      setError("Email is Incorrect, Check Your Credentials.");
      return;
    }
    if (!password) {
      setError("Password is Incorrect, Check Your Credentials.");
      return;
    } else if (password.length < 8) {
      setError("Password must be of at least length 8");
      return;
    } else if (!passwordregex.test(password)) {
      setError("Password must contain Special Character, a Number and a Capital");
      return;
    }
    try {
      setLoading(true);

      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      await updateProfile(user, { displayName: name });

      const authDomain = (process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || '').trim();
      const verificationUrl = authDomain ? `https://${authDomain}` : 'https://focusspace.dev';

      const actionCodeSettings = {
        // Use the Firebase Auth domain as a safe default for continue URL.
        url: verificationUrl,
        handleCodeInApp: true,
        iOS: {
          bundleId: 'com.ahmed.focusSpace',
        },
        android: {
          packageName: 'com.ahmed.focusSpace',
          installApp: true,
          minimumVersion: '1',
        },
      };

      let verificationSent = false;
      try {
        await sendEmailVerification(user, actionCodeSettings);
        verificationSent = true;
      } catch (verificationError) {
        console.warn('Verification email with actionCodeSettings failed, retrying default send.', verificationError);
        try {
          await sendEmailVerification(user);
          verificationSent = true;
        } catch (fallbackError) {
          console.error('Verification email fallback send failed.', fallbackError);
        }
      }

      await setDoc(doc(db, "users", user.uid), {
        uid: user.uid,
        email: email,
        displayName: name,
        createdAt: new Date(),
        pushToken: null,
      });

      // Force a first-time onboarding route before any main screen redirect can occur.
      await AsyncStorage.setItem(`forceOnboarding:${user.uid}`, '1');

      if (verificationSent) {
        console.log(
          'Verify your email',
          'A verification email was sent. Please check your inbox (and spam folder).'
        );
      } else {
        console.log(
          'Account created',
          'Your account was created, but the verification email could not be sent. Check Firebase Auth Email Templates and Authorized Domains.'
        );
      }

      // Root layout auth guard handles post-signup routing to onboarding/main.
    } catch (err) {
      setError(getSignupErrorMessage(err));
    } finally {
      // Keep loader visible after successful signup while auth guard redirects.
      if (!auth.currentUser) {
        setLoading(false);
      }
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
            {/* Logo with beat animation */}
            <View style={{ alignItems: 'center', zIndex: 0 }}>
              <FocusSpaceLogo animationScale={1.85} fontScale={0.24} isActive={isFocused} />
            </View>

            {/* Header */}
            <View style={styles.headerSection}>
              <Text style={[styles.heroSubtitle, { color: colors.text }]}>
                Start cultivating your learning habits.
              </Text>
            </View>

            {/* Error message */}
            {error ? (
              <View style={[styles.errorContainer, isDark && { backgroundColor: 'rgba(192, 57, 43, 0.15)', borderColor: 'rgba(192, 57, 43, 0.3)' }]}>
                <Text style={[styles.errorText, isDark && { color: '#E74C3C' }]}>{error}</Text>
              </View>
            ) : null}

            {/* Input fields */}
            <View style={styles.inputSection}>
              <View style={[styles.inputContainer, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
                <FontAwesome name="user" size={17} color={colors.text} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="Full Name"
                  placeholderTextColor={colors.placeholder}
                  value={name}
                  onChangeText={setName}
                />
              </View>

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

            {/* Sign Up Button */}
            <View style={styles.buttonSection}>
              {loading ? (
                <ActivityIndicator size="large" color={colors.text} />
              ) : (
                <OrganicCard
                  title="Sign Up"
                  onPress={handleSignUp}
                  color={isDark ? '#4A5568' : organicTheme.charcoal}
                  textColor={isDark ? colors.text : organicTheme.bone}
                  height={50}
                  borderRadius={25}
                  fontSize={20}
                  showArrow={false}
                  paddingVertical={0}
                />
              )}
            </View>

          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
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
    paddingBottom: 20,
    paddingTop: 40,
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
    marginBottom: 18,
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
    textAlign: 'center'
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
  inputSection: {
    gap: 10,
    marginBottom: 20,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderWidth: 1,
    borderColor: 'rgba(44, 62, 80, 0.12)',
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 50,
  },
  inputIcon: {
    marginRight: 12,
  },
  input: {
    flex: 1,
    fontFamily: 'Lato_400Regular',
    fontSize: 15,
    color: organicTheme.dark,
  },
  buttonSection: {
    marginBottom: 16,
  },
  footerSection: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
  },
  footerText: {
    fontFamily: 'Lato_400Regular',
    fontSize: 15,
    color: organicTheme.dark,
    opacity: 0.6,
  },
  footerLink: {
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    fontSize: 16,
    color: organicTheme.dark,
    textDecorationLine: 'underline',
  },
});
