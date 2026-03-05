import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, StatusBar, TouchableOpacity, Linking, Alert, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../components/ThemeContext';
import { organicTheme } from '@/components/OrganicCard';
import Feather from '@expo/vector-icons/Feather';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useFonts, PlayfairDisplay_400Regular, PlayfairDisplay_400Regular_Italic } from '@expo-google-fonts/playfair-display';
import { Lato_400Regular } from '@expo-google-fonts/lato';
import { auth } from '@/firebase/firebaseConfig';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { signOut } from 'firebase/auth';
import { useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

const PRIVACY_POLICY_URL = 'https://github.com/Ahmed-Yusuf-1/Future_Focus_Space/blob/main/PRIVACY_POLICY.md';
const TERMS_URL = 'https://github.com/Ahmed-Yusuf-1/Future_Focus_Space/blob/main/TERMS_OF_SERVICE.md';

/**
 * Privacy and Security legal links screen.
 * Provides direct access to policy and terms documents.
 */
export default function PrivacySecurity() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const router = useRouter();
  const [isDeleting, setIsDeleting] = useState(false);

  const [fontsLoaded] = useFonts({
    PlayfairDisplay_400Regular,
    PlayfairDisplay_400Regular_Italic,
    Lato_400Regular,
  });

  // Opens external legal documents using the native browser/app.
  const openPolicy = async (url: string) => {
    try {
      await Linking.openURL(url);
    } catch {
    }
  };

  const runAccountDeletion = async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      Alert.alert('Not signed in', 'You need to be signed in to delete your account.');
      return;
    }

    setIsDeleting(true);

    try {
      const functions = getFunctions();
      const deleteAccount = httpsCallable(functions, 'deleteMyAccountAndData');
      await deleteAccount({});

      await Notifications.cancelAllScheduledNotificationsAsync();
      await AsyncStorage.clear();

      try {
        await signOut(auth);
      } catch {
      }

      Alert.alert('Account deleted', 'Your account and associated app data have been permanently deleted.');
      router.replace('/signin');
    } catch {
      Alert.alert('Deletion failed', 'We could not delete your account right now. Please try again shortly.');
    } finally {
      setIsDeleting(false);
    }
  };

  const confirmAccountDeletion = () => {
    Alert.alert(
      'Delete account and data?',
      'This permanently deletes your account and associated data. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            runAccountDeletion();
          },
        },
      ],
    );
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
            <Text style={[styles.tagText, { color: colors.text }]}>Legal</Text>
          </View>
          <Text style={[styles.heroTitle, { color: colors.text }]}>Privacy <Text style={styles.heroTitleItalic}>& Security</Text></Text>
          <Text style={[styles.heroSubtitle, { color: colors.text }]}>Understand how your data and account are handled.</Text>
        </View>

        <View style={styles.sectionContainer}>
          <TouchableOpacity
            style={[styles.policyCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
            onPress={() => openPolicy(PRIVACY_POLICY_URL)}
          >
            <View style={[styles.iconContainer, { backgroundColor: colors.iconBadge }]}> 
              <Feather name="shield" size={18} color={colors.text} />
            </View>
            <View style={styles.textContainer}>
              <Text style={[styles.title, { color: colors.text }]}>Privacy Policy</Text>
              <Text style={[styles.description, { color: colors.text }]}>Review how personal data is collected, used, and protected.</Text>
            </View>
            <MaterialIcons name="open-in-new" size={18} color={colors.text} style={{ opacity: 0.5 }} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.policyCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
            onPress={() => openPolicy(TERMS_URL)}
          >
            <View style={[styles.iconContainer, { backgroundColor: colors.iconBadge }]}> 
              <Feather name="file-text" size={18} color={colors.text} />
            </View>
            <View style={styles.textContainer}>
              <Text style={[styles.title, { color: colors.text }]}>Terms of Service</Text>
              <Text style={[styles.description, { color: colors.text }]}>Read usage terms, responsibilities, and service expectations.</Text>
            </View>
            <MaterialIcons name="open-in-new" size={18} color={colors.text} style={{ opacity: 0.5 }} />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.policyCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
            onPress={confirmAccountDeletion}
            disabled={isDeleting}
          >
            <View style={[styles.iconContainer, { backgroundColor: colors.iconBadge }]}>
              <Feather name="trash-2" size={18} color={colors.text} />
            </View>
            <View style={styles.textContainer}>
              <Text style={[styles.title, { color: colors.text }]}>Delete Account & Data</Text>
              <Text style={[styles.description, { color: colors.text }]}>Permanently remove your account and all associated app data.</Text>
            </View>
            {isDeleting ? (
              <ActivityIndicator size="small" color={colors.text} />
            ) : (
              <MaterialIcons name="chevron-right" size={18} color={colors.text} style={{ opacity: 0.5 }} />
            )}
          </TouchableOpacity>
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
    fontSize: 36,
    fontFamily: 'PlayfairDisplay_400Regular',
    color: organicTheme.dark,
    lineHeight: 42,
  },
  heroTitleItalic: {
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    fontSize: 36,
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
    paddingTop: 8,
  },
  policyCard: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontFamily: 'Lato_400Regular',
    color: organicTheme.dark,
    fontWeight: '700',
  },
  description: {
    fontSize: 12,
    fontFamily: 'Lato_400Regular',
    color: organicTheme.dark,
    opacity: 0.75,
    marginTop: 3,
    lineHeight: 18,
  },
});
