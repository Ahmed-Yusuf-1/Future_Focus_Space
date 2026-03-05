import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, StatusBar, TouchableOpacity, Linking, Alert, Share } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../components/ThemeContext';
import { organicTheme } from '@/components/OrganicCard';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import Feather from '@expo/vector-icons/Feather';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { useFonts, PlayfairDisplay_400Regular, PlayfairDisplay_400Regular_Italic } from '@expo-google-fonts/playfair-display';
import { Lato_400Regular } from '@expo-google-fonts/lato';

const SUPPORT_EMAIL = 'Ahmed.yusuf.6770@gmail.com';
const INITIAL_FAQ_VISIBLE_COUNT = 4;

// Static FAQ content shown in the support section.
const FAQ_ITEMS = [
  {
    question: 'How does the Spaced Repetition algorithm work?',
    answer:
      'Spaced Repetition is being expanded in this app. The core idea is to review content right before you are likely to forget it, then increase intervals as your recall improves.',
  },
  {
    question: 'Why did my timer stop?',
    answer:
      'If the app was backgrounded, paused in a shared session, or your session ended, the timer may appear to stop. The app now reconciles elapsed time when you return so it stays accurate.',
  },
  {
    question: 'Can I use Pomodoro without internet?',
    answer:
      'Yes. Solo Pomodoro timers run locally. Collaborative sync needs internet and shows a warning when unavailable.',
  },
  {
    question: 'Does Active Recall work offline?',
    answer:
      'Generating new AI summaries and grading needs internet, but cached study materials can load when you are offline.',
  },
  {
    question: 'Why are notifications not showing?',
    answer:
      'Check device notification permissions, in-app notification settings, and battery optimization restrictions.',
  },
  {
    question: 'How can I report a glitch quickly?',
    answer:
      'Use “Report a Bug” below. It pre-fills reproducible context and device details to speed up diagnosis.',
  },
  {
    question: 'Where can I update Pomodoro behavior?',
    answer:
      'Open Settings → Study Settings → Pomodoro Settings to configure session duration and auto-start behavior.',
  },
  {
    question: 'What should I include in a bug report?',
    answer:
      'Include exact steps, expected behavior, actual behavior, and whether issue happens every time.',
  },
];

/**
 * Help and Support screen.
 * Shows FAQs and provides quick contact/report flows.
 */
export default function HelpSupport() {
  const insets = useSafeAreaInsets();
  const { isDark, colors } = useTheme();
  const [showAllFaq, setShowAllFaq] = useState(false);

  const visibleFaqItems = useMemo(
    () => (showAllFaq ? FAQ_ITEMS : FAQ_ITEMS.slice(0, INITIAL_FAQ_VISIBLE_COUNT)),
    [showAllFaq],
  );

  const [fontsLoaded] = useFonts({
    PlayfairDisplay_400Regular,
    PlayfairDisplay_400Regular_Italic,
    Lato_400Regular,
  });

  /**
   * Launches default mail client with prefilled support content.
   * Falls back to native share sheet when no mail app is available.
   */
  const openSupportEmail = async (mode: 'general' | 'bug') => {
    const appVersion = Constants.expoConfig?.version || 'unknown';
    const appBuild =
      (Constants.expoConfig as any)?.ios?.buildNumber ||
      (Constants.expoConfig as any)?.android?.versionCode ||
      'unknown';

    const deviceInfo = [
      `Model: ${Device.modelName || 'unknown'}`,
      `Brand: ${Device.brand || 'unknown'}`,
      `OS: ${Device.osName || 'unknown'} ${Device.osVersion || ''}`.trim(),
      `App Version: ${appVersion}`,
      `App Build: ${String(appBuild)}`,
      `Theme: ${isDark ? 'Dark' : 'Light'}`,
    ].join('\n');

    const subject = mode === 'bug' ? 'Future Focus Space - Bug Report' : 'Future Focus Space - Help Request';

    const plainBody =
      mode === 'bug'
        ? `Hi Support,\n\nI found a bug.\n\nWhat happened:\n[Describe the issue]\n\nSteps to reproduce:\n1) \n2) \n3) \n\nExpected result:\n[What should happen]\n\nActual result:\n[What happened]\n\n${deviceInfo}\n`
        : `Hi Support,\n\nI need help with:\n[Describe your question]\n\n${deviceInfo}\n`;

    const mailtoUrl = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(plainBody)}`;

    try {
      await Linking.openURL(mailtoUrl);
    } catch {
      try {
        await Share.share({
          title: subject,
          message: `Send this to ${SUPPORT_EMAIL}\n\nSubject: ${subject}\n\n${plainBody}`,
        });
      } catch {
        Alert.alert(
          'Email App Not Available',
          `No default email client is set on this device. Install/configure one and use: ${SUPPORT_EMAIL}`
        );
      }
    }
  };

  if (!fontsLoaded) {
    return <View style={{ flex: 1, backgroundColor: colors.gradientStart }} />;
  }

  return (
    <LinearGradient colors={[colors.gradientStart, colors.gradientEnd]} style={styles.container}>
      <StatusBar barStyle={colors.statusBar} />
      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        <View style={[styles.headerSection, { paddingTop: insets.top + 20 }]}>
          <View style={[styles.tagContainer, { borderColor: colors.tagBorder }]}>
            <Text style={[styles.tagText, { color: colors.text }]}>Support</Text>
          </View>
          <Text style={[styles.heroTitle, { color: colors.text }]}>Help <Text style={styles.heroTitleItalic}>& Support</Text></Text>
          <Text style={[styles.heroSubtitle, { color: colors.text }]}>Find quick answers or contact support.</Text>
        </View>

        <View style={styles.sectionContainer}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Frequently Asked Questions</Text>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}> 
            {visibleFaqItems.map((item, index) => (
              <View key={index} style={styles.faqItem}>
                <Text style={[styles.faqQuestion, { color: colors.text }]}>{item.question}</Text>
                <Text style={[styles.faqAnswer, { color: colors.text }]}>{item.answer}</Text>
              </View>
            ))}

            {FAQ_ITEMS.length > INITIAL_FAQ_VISIBLE_COUNT && (
              <TouchableOpacity
                style={[styles.faqToggleButton, { borderColor: colors.cardBorder }]}
                onPress={() => setShowAllFaq((previous) => !previous)}
              >
                <Text style={[styles.faqToggleText, { color: colors.text }]}>
                  {showAllFaq ? 'Show less FAQs' : 'Show all FAQs'}
                </Text>
                <MaterialIcons
                  name={showAllFaq ? 'keyboard-arrow-up' : 'keyboard-arrow-down'}
                  size={20}
                  color={colors.text}
                />
              </TouchableOpacity>
            )}
          </View>
        </View>

        <View style={styles.sectionContainer}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Get in Touch</Text>

          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.blue }]}
            onPress={() => openSupportEmail('general')}
          >
            <MaterialIcons name="mail-outline" size={18} color={colors.text} />
            <Text style={[styles.actionText, { color: colors.text }]}>Contact Developer</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionButton, { backgroundColor: colors.beige }]}
            onPress={() => openSupportEmail('bug')}
          >
            <Feather name="alert-circle" size={18} color={colors.text} />
            <Text style={[styles.actionText, { color: colors.text }]}>Report a Bug</Text>
          </TouchableOpacity>

          <Text style={[styles.noteText, { color: colors.text }]}>Support email: {SUPPORT_EMAIL}</Text>
        </View>
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  headerSection: {
    paddingHorizontal: 24,
    paddingBottom: 20,
  },
  tagContainer: {
    borderWidth: 1,
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 50,
    marginBottom: 16,
  },
  tagText: {
    fontSize: 12,
    fontFamily: 'Lato_400Regular',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    color: organicTheme.dark,
  },
  heroTitle: {
    fontSize: 38,
    fontFamily: 'PlayfairDisplay_400Regular',
    color: organicTheme.dark,
    lineHeight: 44,
  },
  heroTitleItalic: {
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    fontSize: 38,
  },
  heroSubtitle: {
    fontSize: 15,
    fontFamily: 'Lato_400Regular',
    color: organicTheme.dark,
    opacity: 0.65,
    marginTop: 8,
    lineHeight: 22,
  },
  sectionContainer: {
    paddingHorizontal: 24,
    paddingTop: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    color: organicTheme.dark,
    marginBottom: 12,
  },
  card: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    gap: 10,
  },
  faqItem: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(44, 62, 80, 0.12)',
    paddingBottom: 10,
    marginBottom: 2,
  },
  faqQuestion: {
    fontSize: 14,
    fontFamily: 'Lato_400Regular',
    color: organicTheme.dark,
    fontWeight: '700',
    marginBottom: 4,
  },
  faqAnswer: {
    fontSize: 12,
    fontFamily: 'Lato_400Regular',
    color: organicTheme.dark,
    opacity: 0.8,
    lineHeight: 18,
  },
  faqToggleButton: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 8,
    marginTop: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  faqToggleText: {
    fontSize: 13,
    fontFamily: 'Lato_400Regular',
    fontWeight: '600',
    color: organicTheme.dark,
  },
  actionButton: {
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  actionText: {
    fontSize: 14,
    fontFamily: 'Lato_400Regular',
    color: organicTheme.dark,
    fontWeight: '600',
  },
  noteText: {
    fontSize: 12,
    fontFamily: 'Lato_400Regular',
    opacity: 0.65,
    marginTop: 6,
  },
});
