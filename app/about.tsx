/**
 * about.tsx — "About" screen
 *
 * Presents a clean overview of Focus Space with practical, user-facing
 * details and lightweight interactions.
 */
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  TouchableOpacity,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import { useTheme } from '../components/ThemeContext';
import { organicTheme } from '@/components/OrganicCard';
import { useNavigationGuard } from '../components/useNavigationGuard';
import {
  useFonts,
  PlayfairDisplay_400Regular,
  PlayfairDisplay_400Regular_Italic,
} from '@expo-google-fonts/playfair-display';
import { Lato_400Regular } from '@expo-google-fonts/lato';

const HIGHLIGHTS = [
  {
    id: 'sync',
    title: 'Study Together',
    summary: 'Collaborative Pomodoro sessions help you stay accountable.',
    detail:
      'Invite a friend and run synchronized sessions so both of you stay aligned on work and break cycles.',
    iconName: 'users' as const,
  },
  {
    id: 'continuity',
    title: 'Session Recovery',
    summary: 'Your progress is preserved when you return to the app.',
    detail:
      'Active sessions restore state after interruptions, so you can continue without rebuilding your flow.',
    iconName: 'refresh-ccw' as const,
  },
  {
    id: 'personalize',
    title: 'Personalized Flow',
    summary: 'Tune timers, reminders, and sound to match your routine.',
    detail:
      'Customize your setup to reduce friction and make deep work easier to repeat day after day.',
    iconName: 'sliders' as const,
  },
];

export default function About() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const runGuardedNavigation = useNavigationGuard();
  const { colors } = useTheme();
  const [activeHighlightId, setActiveHighlightId] = useState(HIGHLIGHTS[0].id);

  const [fontsLoaded] = useFonts({
    PlayfairDisplay_400Regular,
    PlayfairDisplay_400Regular_Italic,
    Lato_400Regular,
  });

  useEffect(() => {
    if (Platform.OS === 'android') {
      // Enables smooth accordion animation support on Android.
      UIManager.setLayoutAnimationEnabledExperimental?.(true);
    }
  }, []);

  const appName = Constants.expoConfig?.name ?? 'Focus Space';
  const appVersion = Constants.expoConfig?.version ?? '1.0.0';
  const pushOnce = (route: string) => runGuardedNavigation(() => router.push(route as any));

  const toggleHighlight = (id: string) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setActiveHighlightId((current) => (current === id ? '' : id));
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
            <Text style={[styles.tagText, { color: colors.text }]}>About</Text>
          </View>
          <Text style={[styles.heroTitle, { color: colors.text }]}>About <Text style={styles.heroTitleItalic}>Focus Space</Text></Text>
          <Text style={[styles.heroSubtitle, { color: colors.text }]}>A study companion designed to help you build sustainable focus habits.</Text>
        </View>

        <View style={styles.sectionContainer}>
          <View
            style={[
              styles.infoCard,
              { backgroundColor: colors.card, borderColor: colors.cardBorder, marginBottom: 12 },
            ]}
          >
            <View style={[styles.infoIconContainer, { backgroundColor: colors.iconBadge }]}>
              <Ionicons name="sparkles-outline" size={20} color={colors.text} />
            </View>
            <View style={styles.infoTextContainer}>
              <Text style={[styles.infoLabel, { color: colors.text }]}>What this app is for</Text>
              <Text style={[styles.infoHint, { color: colors.text }]}>Focus Space combines timers, active recall, and spaced repetition to help you study with clarity and consistency.</Text>
            </View>
          </View>

          <Text style={[styles.sectionTitle, { color: colors.text }]}>Key Highlights</Text>

          {HIGHLIGHTS.map((highlight) => {
            const isOpen = activeHighlightId === highlight.id;

            return (
              <TouchableOpacity
                key={highlight.id}
                activeOpacity={0.85}
                onPress={() => toggleHighlight(highlight.id)}
                style={[
                  styles.highlightCard,
                  { backgroundColor: colors.card, borderColor: colors.cardBorder },
                ]}
              >
                <View style={[styles.infoIconContainer, { backgroundColor: colors.iconBadge }]}>
                  <Feather name={highlight.iconName} size={18} color={colors.text} />
                </View>

                <View style={styles.highlightTextContainer}>
                  <Text style={[styles.infoValueSmall, { color: colors.text }]}>{highlight.title}</Text>
                  <Text style={[styles.infoHint, { color: colors.text }]}>{highlight.summary}</Text>
                  {isOpen ? (
                    <Text style={[styles.highlightDetail, { color: colors.text }]}>{highlight.detail}</Text>
                  ) : null}
                </View>

                <MaterialIcons
                  name={isOpen ? 'keyboard-arrow-up' : 'keyboard-arrow-down'}
                  size={20}
                  color={colors.text}
                  style={{ opacity: 0.65 }}
                />
              </TouchableOpacity>
            );
          })}

          <View
            style={[
              styles.infoCard,
              { backgroundColor: colors.card, borderColor: colors.cardBorder, marginTop: 4 },
            ]}
          >
            <View style={[styles.infoIconContainer, { backgroundColor: colors.iconBadge }]}>
              <Feather name="check-circle" size={18} color={colors.text} />
            </View>
            <View style={styles.infoTextContainer}>
              <Text style={[styles.infoLabel, { color: colors.text }]}>Best practice</Text>
              <Text style={[styles.infoHint, { color: colors.text }]}>Start with one realistic daily focus block, then increase duration gradually as consistency improves.</Text>
            </View>
          </View>
        </View>

        <View style={styles.sectionContainer}>
          <TouchableOpacity
            style={[styles.supportCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
            activeOpacity={0.85}
            onPress={() => pushOnce('/helpSupport')}
          >
            <View>
              <Text style={[styles.supportTitle, { color: colors.text }]}>Need help getting started?</Text>
              <Text style={[styles.supportSubtitle, { color: colors.text }]}>Visit Help & Support for FAQs and contact options.</Text>
            </View>
            <MaterialIcons name="chevron-right" size={22} color={colors.text} style={{ opacity: 0.65 }} />
          </TouchableOpacity>

          <Text style={[styles.versionText, { color: colors.text }]}>{appName} v{appVersion}</Text>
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
    fontSize: 34,
    fontFamily: 'PlayfairDisplay_400Regular',
    color: organicTheme.dark,
    lineHeight: 38,
  },
  heroTitleItalic: {
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    fontSize: 34,
  },
  heroSubtitle: {
    fontSize: 15,
    fontFamily: 'Lato_400Regular',
    color: organicTheme.dark,
    opacity: 0.72,
    marginTop: 10,
    lineHeight: 22,
  },
  sectionContainer: {
    paddingHorizontal: 24,
    paddingTop: 8,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    color: organicTheme.dark,
    marginBottom: 10,
  },
  infoCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  highlightCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
  },
  infoIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  infoTextContainer: {
    flex: 1,
  },
  highlightTextContainer: {
    flex: 1,
    paddingRight: 10,
  },
  infoLabel: {
    fontSize: 12,
    fontFamily: 'Lato_400Regular',
    color: organicTheme.dark,
    opacity: 0.7,
  },
  infoValueSmall: {
    fontSize: 15,
    fontFamily: 'Lato_400Regular',
    color: organicTheme.dark,
    marginTop: 1,
    fontWeight: '700',
  },
  infoHint: {
    fontSize: 12,
    fontFamily: 'Lato_400Regular',
    color: organicTheme.dark,
    opacity: 0.8,
    marginTop: 4,
    lineHeight: 18,
  },
  highlightDetail: {
    fontSize: 12,
    fontFamily: 'Lato_400Regular',
    color: organicTheme.dark,
    marginTop: 8,
    lineHeight: 18,
    opacity: 0.9,
  },
  supportCard: {
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 6,
  },
  supportTitle: {
    fontSize: 14,
    fontFamily: 'Lato_400Regular',
    fontWeight: '700',
  },
  supportSubtitle: {
    fontSize: 12,
    fontFamily: 'Lato_400Regular',
    opacity: 0.72,
    marginTop: 4,
  },
  versionText: {
    fontSize: 12,
    fontFamily: 'Lato_400Regular',
    opacity: 0.55,
    textAlign: 'center',
    marginTop: 14,
  },
});
