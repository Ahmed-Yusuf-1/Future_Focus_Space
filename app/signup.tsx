import { View, Text, TextInput, StyleSheet, ActivityIndicator, ScrollView, KeyboardAvoidingView, Platform, TouchableWithoutFeedback, Keyboard, Pressable, Linking } from 'react-native';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { FontAwesome } from '@expo/vector-icons';
import { auth, db } from '../firebase/firebaseConfig';
import { createUserWithEmailAndPassword, updateProfile, sendEmailVerification, GoogleAuthProvider, signInWithCredential, getAdditionalUserInfo } from 'firebase/auth';
import { FirebaseError } from 'firebase/app';
import { emailregex, passwordregex } from '@/components/regex';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { LinearGradient } from 'expo-linear-gradient';
import { OrganicCard, organicTheme } from '@/components/OrganicCard';
import { FocusSpaceLogo } from '../components/FocusSpaceLogo';
import { useTheme } from '../components/ThemeContext';
import { GoogleAuthButton } from '@/components/GoogleAuthButton';
import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import { useIsFocused } from 'expo-router/react-navigation';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { logSignupStart, logSignupSuccess, logSignupFail } from '@/components/analytics';

const GOOGLE_WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
const TERMS_URL = process.env.EXPO_PUBLIC_TERMS_URL || 'https://focusspace.dev/terms.html';
const PRIVACY_URL = process.env.EXPO_PUBLIC_PRIVACY_URL || 'https://focusspace.dev/privacy.html';

GoogleSignin.configure({
  // Firebase Google Auth in React Native requires the OAuth Web Client ID.
  webClientId: GOOGLE_WEB_CLIENT_ID,
});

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
  const [secureText, setSecureText] = useState(true);
  const [email, setEmail] = useState<string>("");
  const [name, setName] = useState<string>("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const { isDark, colors } = useTheme();
  const isFocused = useIsFocused();
  const router = useRouter();

  // Handles Google signup/signin and initializes profile data for new accounts.
  const handleGoogleSignIn = async () => {
    let googleAuthSucceeded = false;

    try {
      setError('');
      setLoading(true);
      logSignupStart('google');

      if (!GOOGLE_WEB_CLIENT_ID) {
        throw new Error('Missing EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID in build environment.');
      }

      await GoogleSignin.hasPlayServices();
      const userInfo = await GoogleSignin.signIn();

      // Newer SDK responses may nest idToken under data, so we check both shapes.
      const responseIdToken = (userInfo as any)?.data?.idToken ?? (userInfo as any)?.idToken;
      const tokens = !responseIdToken ? await GoogleSignin.getTokens() : null;
      const idToken = responseIdToken ?? tokens?.idToken;

      if (!idToken) {
        throw new Error('Google sign-in returned no idToken.');
      }

      const credential = GoogleAuthProvider.credential(idToken);
      const userCredential = await signInWithCredential(auth, credential);
      const additionalInfo = getAdditionalUserInfo(userCredential);
      const user = userCredential.user;

      if (additionalInfo?.isNewUser) {
        // Keep Firestore profile creation idempotent if retries happen.
        await setDoc(doc(db, 'users', user.uid), {
          uid: user.uid,
          email: user.email ?? '',
          displayName: user.displayName ?? '',
          createdAt: serverTimestamp(),
          pushToken: null,
        }, { merge: true });

        await AsyncStorage.setItem(`forceOnboarding:${user.uid}`, '1');
        logSignupSuccess('google');
      }

      googleAuthSucceeded = true;
    } catch (googleError: any) {
      console.error('Google Sign-In Error:', googleError);
      if (googleError?.code === statusCodes.SIGN_IN_CANCELLED) {
        setError('Google sign-in was cancelled.');
        logSignupFail('google', 'google_cancelled');
      } else if (googleError?.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
        setError('Google Play Services is unavailable or outdated on this device.');
        logSignupFail('google', 'google_play_unavailable');
      } else if (googleError?.code === statusCodes.IN_PROGRESS) {
        setError('Google sign-in is already in progress. Please wait.');
        logSignupFail('google', 'google_in_progress');
      } else if (googleError?.code === '10' || googleError?.message?.includes('DEVELOPER_ERROR')) {
        setError('Google Sign-In setup mismatch detected. Add your Play App Signing SHA-1/SHA-256 to Firebase and download a fresh google-services.json.');
        logSignupFail('google', 'google_config_mismatch');
      } else {
        setError('Failed to sign up with Google. Check Google/Firebase client ID and Play signing SHA setup.');
        logSignupFail('google', 'network_or_unknown');
      }
    } finally {
      if (!googleAuthSucceeded && !auth.currentUser) {
        setLoading(false);
      }
    }
  };

  // Validates user input, creates the account, then stores profile metadata.
  const handleSignUp = async () => {
    Keyboard.dismiss();
    setError('');
    logSignupStart('email');
    const normalizedEmail = email.trim().toLowerCase();
    if (!name.trim()) {
      setError("Please enter your full name.");
      logSignupFail('email', 'validation_error');
      return;
    }

    // Sanitize name: only allow letters, spaces, hyphens, and apostrophes
    const nameRegex = /^[\p{L}\s'-]{1,50}$/u;
    if (!nameRegex.test(name.trim())) {
      setError("Name can only contain letters, spaces, hyphens, and apostrophes (max 50 chars).");
      return;
    }

    if (!normalizedEmail || !emailregex.test(normalizedEmail)) {
      setError("Email is Incorrect, Check Your Credentials.");
      logSignupFail('email', 'invalid_email');
      return;
    }
    if (!password) {
      setError("Password is Incorrect, Check Your Credentials.");
      logSignupFail('email', 'validation_error');
      return;
    } else if (password.length < 8) {
      setError("Password must be of at least length 8");
      logSignupFail('email', 'weak_password');
      return;
    } else if (!passwordregex.test(password)) {
      setError("Password must contain Special Character, a Number and a Capital");
      logSignupFail('email', 'weak_password');
      return;
    }
    try {
      setLoading(true);

      const userCredential = await createUserWithEmailAndPassword(auth, normalizedEmail, password);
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
        // Try dynamic-link aware settings first for better cross-platform behavior.
        await sendEmailVerification(user, actionCodeSettings);
        verificationSent = true;
      } catch (verificationError) {
        console.warn('Verification email with actionCodeSettings failed, retrying default send.', verificationError);
        try {
          // Fallback prevents total signup failure if action-code settings are rejected.
          await sendEmailVerification(user);
          verificationSent = true;
        } catch (fallbackError) {
          console.error('Verification email fallback send failed.', fallbackError);
        }
      }

      await setDoc(doc(db, "users", user.uid), {
        uid: user.uid,
        email: normalizedEmail,
        displayName: name,
        createdAt: serverTimestamp(),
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

      logSignupSuccess('email');
      // Root layout auth guard handles post-signup routing to onboarding/main.
    } catch (err) {
      setError(getSignupErrorMessage(err));
      if (err instanceof FirebaseError) {
        const reasonMap: Record<string, Parameters<typeof logSignupFail>[1]> = {
          'auth/email-already-in-use': 'email_in_use',
          'auth/invalid-email': 'invalid_email',
          'auth/weak-password': 'weak_password',
        };
        logSignupFail('email', reasonMap[err.code] ?? 'network_or_unknown');
      } else {
        logSignupFail('email', 'network_or_unknown');
      }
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
                  autoComplete="name"
                  textContentType="name"
                  autoCorrect={false}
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
                  autoCorrect={false}
                  autoComplete="email"
                  textContentType="emailAddress"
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
                  secureTextEntry={secureText}
                  autoComplete="new-password"
                  textContentType="newPassword"
                  autoCorrect={false}
                  autoCapitalize="none"
                />
                <Pressable onPress={() => setSecureText((prev) => !prev)} style={styles.passwordToggle}>
                  <FontAwesome name={secureText ? 'eye-slash' : 'eye'} size={16} color={colors.text} />
                </Pressable>
              </View>
            </View>

            {/* Terms & Privacy consent */}
            <Text style={[styles.consentText, { color: colors.text }]}>
              By signing up, you agree to our{' '}
              <Text
                style={styles.consentLink}
                onPress={() => Linking.openURL(TERMS_URL)}
              >
                Terms of Service
              </Text>
              {' '}and{' '}
              <Text
                style={styles.consentLink}
                onPress={() => Linking.openURL(PRIVACY_URL)}
              >
                Privacy Policy
              </Text>
              .
            </Text>

            {/* Sign Up Button */}
            <View style={styles.buttonSection}>
              {loading ? (
                <ActivityIndicator size="large" color={colors.text} />
              ) : (
                <>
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

                  <GoogleAuthButton
                    onPress={handleGoogleSignIn}
                    label="Start with Google"
                    disabled={loading}
                  />
                </>
              )}
            </View>

            {/* Sign In CTA */}
            <View style={styles.footerSection}>
              <Text style={[styles.footerText, { color: colors.text }]}>Already have an account? </Text>
              <Pressable onPress={() => router.back()}>
                <Text style={[styles.footerLink, { color: colors.text }]}>Sign in</Text>
              </Pressable>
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
  passwordToggle: {
    paddingLeft: 10,
    paddingVertical: 6,
  },
  consentText: {
    fontFamily: 'Lato_400Regular',
    fontSize: 12,
    textAlign: 'center',
    opacity: 0.7,
    lineHeight: 18,
    marginBottom: 12,
  },
  consentLink: {
    fontFamily: 'Lato_700Bold',
    textDecorationLine: 'underline',
    opacity: 1,
  },
  buttonSection: {
    marginBottom: 16,
    gap: 15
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
