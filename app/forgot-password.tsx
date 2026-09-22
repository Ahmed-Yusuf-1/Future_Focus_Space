import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ActivityIndicator,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  Pressable,
} from 'react-native';
import { useState } from 'react';
import { useRouter } from 'expo-router';
import { FontAwesome } from '@expo/vector-icons';
import { sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../firebase/firebaseConfig';
import { emailregex } from '@/components/regex';
import { LinearGradient } from 'expo-linear-gradient';
import { OrganicCard, organicTheme } from '@/components/OrganicCard';
import { FocusSpaceLogo } from '../components/FocusSpaceLogo';
import { useTheme } from '../components/ThemeContext';
import { useIsFocused } from 'expo-router/react-navigation';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { isDark, colors } = useTheme();
  const isFocused = useIsFocused();

  const handlePasswordReset = async () => {
    Keyboard.dismiss();
    setSuccessMessage('');

    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      setError('Please enter your email for reset.');
      return;
    }

    if (!emailregex.test(normalizedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    try {
      setLoading(true);
      setError('');
      await sendPasswordResetEmail(auth, normalizedEmail);
      setLoading(false);
      setSuccessMessage('Check your inbox. A password reset link has been sent to your email.');
    } catch {
      setError('Failed to send reset email. Make sure your email is correct.');
      setLoading(false);
    }
  };

  return (
    <LinearGradient colors={[colors.gradientStart, colors.gradientEnd]} style={styles.container}>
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
            <View style={{ alignItems: 'center', justifyContent: 'flex-start', zIndex: 0 }}>
              <FocusSpaceLogo animationScale={1.85} fontScale={0.24} isActive={isFocused} />
            </View>

            <View style={[styles.headerSection, { zIndex: 1 }]}>
              <Text style={[styles.heroSubtitle, { color: colors.text }]}>Reset your password</Text>
            </View>

            {error ? (
              <View
                style={[
                  styles.errorContainer,
                  { zIndex: 1 },
                  isDark && {
                    backgroundColor: 'rgba(192, 57, 43, 0.15)',
                    borderColor: 'rgba(192, 57, 43, 0.3)',
                  },
                ]}
              >
                <Text style={[styles.errorText, isDark && { color: '#E74C3C' }]}>{error}</Text>
              </View>
            ) : null}

            {successMessage ? (
              <View
                style={[
                  styles.successContainer,
                  { zIndex: 1 },
                  isDark && {
                    backgroundColor: 'rgba(39, 174, 96, 0.2)',
                    borderColor: 'rgba(39, 174, 96, 0.45)',
                  },
                ]}
              >
                <Text style={[styles.successText, isDark && { color: '#7DFFB3' }]}>{successMessage}</Text>
              </View>
            ) : null}

            <View style={[styles.inputSection, { zIndex: 1 }]}>
              <View
                style={[
                  styles.inputContainer,
                  { backgroundColor: colors.inputBg, borderColor: colors.inputBorder },
                ]}
              >
                <FontAwesome name="envelope" size={14} color={colors.text} style={styles.inputIcon} />
                <TextInput
                  style={[styles.input, { color: colors.text }]}
                  placeholder="Enter email for reset"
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
            </View>

            <View style={[styles.buttonSection, { zIndex: 1 }]}>
              {loading ? (
                <ActivityIndicator size="large" color={colors.text} />
              ) : (
                <>
                  <OrganicCard
                    title="Password Reset"
                    onPress={handlePasswordReset}
                    color={isDark ? '#4A5568' : organicTheme.charcoal}
                    textColor={isDark ? colors.text : organicTheme.bone}
                    height={50}
                    borderRadius={25}
                    fontSize={20}
                    showArrow={false}
                    paddingVertical={0}
                  />

                  <View style={styles.footerSection}>
                    <Pressable onPress={() => router.back()}>
                      <Text style={[styles.footerLink, { color: colors.text }]}>Back to Sign In</Text>
                    </Pressable>
                  </View>
                </>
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
    justifyContent: 'center',
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 28,
    paddingBottom: 30,
    paddingTop: 60,
    justifyContent: 'center',
  },
  headerSection: {
    marginBottom: 24,
    alignItems: 'center',
  },
  heroSubtitle: {
    fontSize: 20,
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
    alignItems: 'center',
    marginTop: 12,
  },
  footerLink: {
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    fontSize: 16,
    color: organicTheme.dark,
    textDecorationLine: 'underline',
  },
});
