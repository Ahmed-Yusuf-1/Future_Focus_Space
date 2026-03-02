import React from 'react';
import { View, Text, StyleSheet, ScrollView, StatusBar } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Constants from 'expo-constants';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTheme } from '../components/ThemeContext';
import { organicTheme } from '@/components/OrganicCard';
import { useFonts, PlayfairDisplay_400Regular, PlayfairDisplay_400Regular_Italic } from '@expo-google-fonts/playfair-display';
import { Lato_400Regular } from '@expo-google-fonts/lato';

export default function About() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();

  const [fontsLoaded] = useFonts({
    PlayfairDisplay_400Regular,
    PlayfairDisplay_400Regular_Italic,
    Lato_400Regular,
  });

  const expoConfig = Constants.expoConfig;
  const appName = expoConfig?.name ?? 'Future Focus Space';
  const appVersion = expoConfig?.version ?? '1.0.0';
  const androidPackage = expoConfig?.android?.package ?? 'N/A';
  const iosBundle = expoConfig?.ios?.bundleIdentifier ?? 'N/A';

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
            <Text style={[styles.tagText, { color: colors.text }]}>Application Info</Text>
          </View>
          <Text style={[styles.heroTitle, { color: colors.text }]}>About <Text style={styles.heroTitleItalic}>Focus Space</Text></Text>
          <Text style={[styles.heroSubtitle, { color: colors.text }]}>A focus and study companion built around consistent, intentional progress.</Text>
        </View>

        <View style={styles.sectionContainer}>
          <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <View style={[styles.infoIconContainer, { backgroundColor: colors.iconBadge }]}>
              <Ionicons name="apps-outline" size={20} color={colors.text} />
            </View>
            <View style={styles.infoTextContainer}>
              <Text style={[styles.infoLabel, { color: colors.text }]}>App Name</Text>
              <Text style={[styles.infoValue, { color: colors.text }]}>{appName}</Text>
            </View>
          </View>

          <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <View style={[styles.infoIconContainer, { backgroundColor: colors.iconBadge }]}>
              <Feather name="tag" size={18} color={colors.text} />
            </View>
            <View style={styles.infoTextContainer}>
              <Text style={[styles.infoLabel, { color: colors.text }]}>Version</Text>
              <Text style={[styles.infoValue, { color: colors.text }]}>{appVersion}</Text>
            </View>
          </View>

          <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <View style={[styles.infoIconContainer, { backgroundColor: colors.iconBadge }]}>
              <Feather name="target" size={18} color={colors.text} />
            </View>
            <View style={styles.infoTextContainer}>
              <Text style={[styles.infoLabel, { color: colors.text }]}>Purpose</Text>
              <Text style={[styles.infoHint, { color: colors.text }]}>Helping learners build consistent focus and stronger retention over time.</Text>
            </View>
          </View>
        </View>

        <View style={styles.sectionContainer}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Platform Identity</Text>

          <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <View style={[styles.infoIconContainer, { backgroundColor: colors.iconBadge }]}>
              <Ionicons name="logo-android" size={20} color={colors.text} />
            </View>
            <View style={styles.infoTextContainer}>
              <Text style={[styles.infoLabel, { color: colors.text }]}>Android Package</Text>
              <Text style={[styles.infoValueSmall, { color: colors.text }]}>{androidPackage}</Text>
            </View>
          </View>

          <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <View style={[styles.infoIconContainer, { backgroundColor: colors.iconBadge }]}>
              <Ionicons name="logo-apple" size={20} color={colors.text} />
            </View>
            <View style={styles.infoTextContainer}>
              <Text style={[styles.infoLabel, { color: colors.text }]}>iOS Bundle ID</Text>
              <Text style={[styles.infoValueSmall, { color: colors.text }]}>{iosBundle}</Text>
            </View>
          </View>
        </View>


        <View style={styles.sectionContainer}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>What Makes It Different</Text>

          <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <View style={styles.featureList}>
              <Text style={[styles.featureItem, { color: colors.text }]}>• Collaborative Pomodoro: Invite a friend and run synchronized sessions together for accountability.</Text>
              <Text style={[styles.featureItem, { color: colors.text }]}>• Smart Session Recovery: Ongoing sessions recover state when users return to the app.</Text>
              <Text style={[styles.featureItem, { color: colors.text }]}>• Personalized Experience: Theme, notification, sound, and timer preferences adapt the workflow to each learner.</Text>
            </View>
          </View>
        </View>

        <View style={styles.sectionContainer}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Legal & Policies</Text>

          <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <View style={[styles.infoIconContainer, { backgroundColor: colors.iconBadge }]}>
              <Feather name="shield" size={18} color={colors.text} />
            </View>
            <View style={styles.infoTextContainer}>
              <Text style={[styles.infoLabel, { color: colors.text }]}>Privacy Policy</Text>
              <Text style={[styles.infoHint, { color: colors.text }]}>Status: Coming soon</Text>
            </View>
          </View>

          <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
            <View style={[styles.infoIconContainer, { backgroundColor: colors.iconBadge }]}>
              <Feather name="file-text" size={18} color={colors.text} />
            </View>
            <View style={styles.infoTextContainer}>
              <Text style={[styles.infoLabel, { color: colors.text }]}>Terms of Service</Text>
              <Text style={[styles.infoHint, { color: colors.text }]}>Status: Coming soon</Text>
            </View>
          </View>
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
    opacity: 0.7,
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
  infoLabel: {
    fontSize: 12,
    fontFamily: 'Lato_400Regular',
    color: organicTheme.dark,
    opacity: 0.7,
  },
  infoValue: {
    fontSize: 18,
    fontFamily: 'PlayfairDisplay_400Regular',
    color: organicTheme.dark,
    marginTop: 2,
  },
  infoValueSmall: {
    fontSize: 13,
    fontFamily: 'Lato_400Regular',
    color: organicTheme.dark,
    marginTop: 2,
  },
  infoHint: {
    fontSize: 12,
    fontFamily: 'Lato_400Regular',
    color: organicTheme.dark,
    opacity: 0.8,
    marginTop: 4,
    lineHeight: 18,
  },
  featureList: {
    width: '100%',
  },
  featureItem: {
    fontSize: 13,
    fontFamily: 'Lato_400Regular',
    color: organicTheme.dark,
    lineHeight: 21,
    marginBottom: 4,
  },
});
