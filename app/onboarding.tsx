import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Dimensions,
  Pressable,
  NativeSyntheticEvent,
  NativeScrollEvent,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { sendEmailVerification } from 'firebase/auth';

import { auth } from '@/firebase/firebaseConfig';
import { useTheme } from '@/components/ThemeContext';

const { width } = Dimensions.get('window');

type Slide = {
  id: string;
  title: string;
  subtitle: string;
  icon: keyof typeof MaterialCommunityIcons.glyphMap;
};

const SLIDES: Slide[] = [
  {
    id: '1',
    title: 'Welcome to Focus Space',
    subtitle: 'This is your calm study hub. Learn with your mind, not against it.',
    icon: 'rocket-launch-outline',
  },
  {
    id: '2',
    title: 'Use Active Recall',
    subtitle: 'Train long-term memory by retrieving answers instead of rereading.',
    icon: 'brain',
  },
  {
    id: '3',
    title: 'Flow with Pomodoro',
    subtitle: 'Work in focused sprints with intentional breaks to keep energy high.',
    icon: 'timer-sand',
  },
  {
    id: '4',
    title: 'Build Your Focus Rhythm',
    subtitle: 'Small daily wins compound fast. You are ready to start your first session.',
    icon: 'calendar-check-outline',
  },
  {
    id: '5',
    title: 'Verify Your Email',
    subtitle: 'Before entering the app, verify your email from your inbox (or spam folder), then tap Get Started.',
    icon: 'email-check-outline',
  },
];

export default function Onboarding() {
  const insets = useSafeAreaInsets();
  const { colors, isDark } = useTheme();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const listRef = useRef<FlatList<Slide>>(null);

  // Enforce verification only for password-auth users; social providers are already trusted.
  const requiresEmailVerification =
    !!auth.currentUser?.providerData?.some((provider) => provider.providerId === 'password') &&
    !auth.currentUser?.emailVerified;

  const finishOnboarding = async () => {
    const uid = auth.currentUser?.uid;

    if (!uid) {
      router.replace('/signin');
      return;
    }

    try {
      setSaving(true);

      // Refresh user metadata so emailVerified reflects the latest server state.
      if (auth.currentUser) {
        await auth.currentUser.reload();
      }

      const stillUnverified =
        !!auth.currentUser?.providerData?.some((provider) => provider.providerId === 'password') &&
        !auth.currentUser?.emailVerified;

      if (stillUnverified) {
        setErrorMessage('Please verify your email before continuing. Check inbox/spam, then tap Get Started again.');
        return;
      }

      await AsyncStorage.setItem(`onboardingSeen:${uid}`, '1');
      await AsyncStorage.removeItem(`forceOnboarding:${uid}`);
      router.replace('/(tabs)/main');
    } finally {
      setSaving(false);
    }
  };

  const resendVerificationEmail = async () => {
    if (!auth.currentUser) {
      return;
    }

    try {
      setResending(true);
      // Resend is only shown on final slide for verification-gated accounts.
      await sendEmailVerification(auth.currentUser);
      Alert.alert('Verification Email Sent', 'Please check your inbox and spam folder for the verification link.');
    } catch {
      setErrorMessage('Could not resend verification email right now. Please try again shortly.');
    } finally {
      setResending(false);
    }
  };

  const handleScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const index = Math.round(event.nativeEvent.contentOffset.x / width);
    setCurrentIndex(index);
  };

  const onNext = () => {
    setErrorMessage('');

    if (currentIndex >= SLIDES.length - 1) {
      finishOnboarding();
      return;
    }

    listRef.current?.scrollToIndex({ index: currentIndex + 1, animated: true });
  };

  if (saving) {
    return (
      <LinearGradient colors={[colors.gradientStart, colors.gradientEnd]} style={styles.container}>
        <View style={styles.fullScreenLoader}>
          <ActivityIndicator size="large" color={colors.text} />
          <Text style={[styles.loaderText, { color: colors.text }]}>Preparing your Focus Space...</Text>
        </View>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={[colors.gradientStart, colors.gradientEnd]} style={styles.container}>
      <View style={[styles.content, { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 20 }]}> 
        <FlatList
          ref={listRef}
          data={SLIDES}
          keyExtractor={(item) => item.id}
          horizontal
          pagingEnabled
          bounces={false}
          decelerationRate="fast"
          removeClippedSubviews={false}
          scrollEventThrottle={16}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={handleScrollEnd}
          renderItem={({ item }) => (
            <View style={styles.slide}>
              <View style={[styles.iconWrap, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}> 
                <MaterialCommunityIcons name={item.icon} size={42} color={colors.text} />
              </View>
              <Text style={[styles.title, { color: colors.text }]}>{item.title}</Text>
              <Text style={[styles.subtitle, { color: colors.text }]}>{item.subtitle}</Text>
            </View>
          )}
        />

        <View style={styles.footer}>
          {!!errorMessage && (
            <Text style={[styles.errorText, { color: isDark ? '#FCA5A5' : '#B42318' }]}>{errorMessage}</Text>
          )}

          <View style={styles.dots}>
            {SLIDES.map((slide, index) => {
              const isActive = index === currentIndex;
              return (
                <View
                  key={slide.id}
                  style={[
                    styles.dot,
                    {
                      backgroundColor: isActive ? colors.text : isDark ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.2)',
                      width: isActive ? 20 : 8,
                    },
                  ]}
                />
              );
            })}
          </View>

          <View style={styles.actions}>
            {currentIndex < SLIDES.length - 1 ? (
              <Pressable onPress={finishOnboarding} style={styles.linkButton} disabled={saving}>
                <Text style={[styles.linkText, { color: colors.text }]}>Skip</Text>
              </Pressable>
            ) : (
              <Pressable
                onPress={resendVerificationEmail}
                style={styles.linkButton}
                disabled={saving || resending || !requiresEmailVerification}
              >
                {resending ? (
                  <ActivityIndicator size="small" color={colors.text} />
                ) : (
                  <Text
                    style={[
                      styles.linkText,
                      {
                        color: requiresEmailVerification ? colors.text : isDark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.35)',
                      },
                    ]}
                  >
                    Resend Email
                  </Text>
                )}
              </Pressable>
            )}

            <Pressable
              onPress={onNext}
              style={[styles.primaryButton, { backgroundColor: isDark ? '#4A5568' : '#2F3A2D' }]}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator size="small" color="#fff" />
              ) : (
                <Text style={styles.primaryButtonText}>
                  {currentIndex === SLIDES.length - 1 ? 'Get Started' : 'Next'}
                </Text>
              )}
            </Pressable>
          </View>
        </View>
      </View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  slide: {
    width,
    paddingHorizontal: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconWrap: {
    width: 92,
    height: 92,
    borderRadius: 28,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 32,
    textAlign: 'center',
    fontFamily: 'PlayfairDisplay_400Regular',
    marginBottom: 14,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 24,
    opacity: 0.75,
    textAlign: 'center',
    fontFamily: 'Lato_400Regular',
    maxWidth: 320,
  },
  footer: {
    paddingHorizontal: 28,
    paddingTop: 12,
  },
  errorText: {
    fontSize: 14,
    textAlign: 'center',
    fontFamily: 'Lato_400Regular',
    marginBottom: 10,
  },
  dots: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  dot: {
    height: 8,
    borderRadius: 99,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  linkButton: {
    minWidth: 72,
    height: 44,
    justifyContent: 'center',
  },
  linkText: {
    fontSize: 16,
    fontFamily: 'Lato_400Regular',
  },
  primaryButton: {
    minWidth: 140,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 22,
  },
  primaryButtonText: {
    color: '#ffffff',
    fontSize: 16,
    fontFamily: 'Lato_400Regular',
  },
  fullScreenLoader: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    paddingHorizontal: 24,
  },
  loaderText: {
    fontSize: 16,
    textAlign: 'center',
    fontFamily: 'Lato_400Regular',
    opacity: 0.8,
  },
});
