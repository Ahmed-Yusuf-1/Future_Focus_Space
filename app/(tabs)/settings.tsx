/**
 * Settings Screen Component
 * 
 * This screen allows users to customize their app experience including:
 * - General settings (notifications, sound effects, dark mode)
 * - Study settings (auto-start breaks, timer duration, study goals)
 * - Account & Support (account settings, privacy, help, about)
 * - Logout functionality
 * 
 * Settings are organized into logical groups with toggle switches and
 * navigation arrows for different setting types.
 */

import React, { useState } from 'react';
// React Native core UI components
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Switch, StatusBar } from 'react-native';
// Smooth gradient backgrounds
import { LinearGradient } from 'expo-linear-gradient';
// Handle safe areas for notches and system UI
import { useSafeAreaInsets } from 'react-native-safe-area-context';
// Reusable card component and theme colors
import { OrganicCard, organicTheme } from '../../components/OrganicCard';
// Firebase authentication instance
import { auth } from '../../firebase/firebaseConfig';
// Theme context for dark mode
import { useTheme } from '../../components/ThemeContext';
// Firebase sign out method for logout functionality
import { signOut } from 'firebase/auth';
// Expo Router for navigation after logout
import { useRouter } from 'expo-router';
// Icon libraries for UI elements
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
// Custom Google Fonts
import { useFonts, PlayfairDisplay_400Regular, PlayfairDisplay_400Regular_Italic } from '@expo-google-fonts/playfair-display';
import { Lato_400Regular } from '@expo-google-fonts/lato';
import * as Notifications from 'expo-notifications';
import { doc, setDoc } from 'firebase/firestore';
import { db } from '../../firebase/firebaseConfig';
import {
    getNotificationsEnabled,
    setNotificationsEnabled as persistNotificationsEnabled,
    getSoundEffectsEnabled,
    setSoundEffectsEnabled as persistSoundEffectsEnabled,
} from '../../components/notificationSettings';
import { useNavigationGuard } from '../../components/useNavigationGuard';

/**
 * Main Settings component that renders the settings page.
 * Manages toggle states for various app preferences.
 */
export default function Settings() {
    // Get safe area insets for proper padding on devices with notches
    const insets = useSafeAreaInsets();
    
    // Expo Router hook for programmatic navigation
    const router = useRouter();
    const runGuardedNavigation = useNavigationGuard();
    
    // ============================================
    // STATE MANAGEMENT FOR SETTINGS TOGGLES
    // ============================================
    
    // Toggle state for push notifications (default: enabled)
    const [notificationsEnabled, setNotificationsEnabled] = useState(true);
    
    // Toggle state for sound effects on timers and notifications (default: enabled)
    const [soundEnabled, setSoundEnabled] = useState(true);
    
    // Dark mode from ThemeContext
    const { isDark, toggleTheme, colors } = useTheme();
    
    // Load custom Google Fonts asynchronously
    const [fontsLoaded] = useFonts({
        PlayfairDisplay_400Regular,       // Serif font for headings
        PlayfairDisplay_400Regular_Italic, // Italic variant
        Lato_400Regular,                   // Sans-serif for body
    });

    React.useEffect(() => {
        const loadPreferences = async () => {
            const [notificationsPref, soundPref] = await Promise.all([
                getNotificationsEnabled(),
                getSoundEffectsEnabled(),
            ]);
            setNotificationsEnabled(notificationsPref);
            setSoundEnabled(soundPref);
        };
        loadPreferences();
    }, []);

    const handleNotificationsToggle = async (enabled: boolean) => {
        setNotificationsEnabled(enabled);
        await persistNotificationsEnabled(enabled);

        if (!enabled) {
            await Notifications.cancelAllScheduledNotificationsAsync();
            const currentUser = auth.currentUser;
            if (currentUser) {
                await setDoc(doc(db, 'users', currentUser.uid), { pushToken: null }, { merge: true });
            }
        }
    };

    const handleSoundToggle = async (enabled: boolean) => {
        setSoundEnabled(enabled);
        await persistSoundEffectsEnabled(enabled);

        if (!enabled) {
            await Notifications.cancelAllScheduledNotificationsAsync();
        }
    };

    /**
     * Handle user logout
     * Signs out from Firebase and redirects to sign-in screen
     */
    const handleLogout = async () => {
        try {
            // Sign out from Firebase authentication
            await signOut(auth);
            // Navigate to sign-in screen and replace current route
            // (prevents going back to settings after logout)
            router.replace('../signin');
        } catch (err) {
            // Log any errors during sign out process
            console.error(err);
        }
    };

    const pushOnce = (route: string) => {
        runGuardedNavigation(() => router.push(route as any));
    };

    // Wait for fonts to load before rendering
    if (!fontsLoaded) {
        return <View style={{ flex: 1, backgroundColor: colors.gradientStart }} />;
    }

    return (
        <LinearGradient
            colors={[colors.gradientStart, colors.gradientEnd]}
            style={styles.container}
        >
            <StatusBar barStyle={colors.statusBar} />
            <ScrollView 
                style={styles.scrollView}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 40 }}
            >
                {/* Header Section */}
                <View style={[styles.headerSection, { paddingTop: insets.top + 20 }]}>
                    <View style={[styles.tagContainer, { borderColor: colors.tagBorder }]}>
                        <Text style={[styles.tagText, { color: colors.text }]}>Preferences</Text>
                    </View>
                    <Text style={[styles.heroTitle, { color: colors.text }]}>
                        Your
                        <Text style={styles.heroTitleItalic}> Settings</Text>
                    </Text>
                    <Text style={[styles.heroSubtitle, { color: colors.text }]}>
                        Customize your learning experience to match your style.
                    </Text>
                </View>

                {/* General Settings */}
                <View style={styles.sectionContainer}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>General</Text>

                    <View style={[styles.settingCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                        <View style={[styles.settingIconContainer, { backgroundColor: colors.iconBadge }]}>
                            <Ionicons name="notifications-outline" size={20} color={colors.text} />
                        </View>
                        <View style={styles.settingTextContainer}>
                            <Text style={[styles.settingLabel, { color: colors.text }]}>Notifications</Text>
                            <Text style={[styles.settingDescription, { color: colors.text }]}>Enable push notifications</Text>
                        </View>
                        <Switch
                            value={notificationsEnabled}
                            onValueChange={handleNotificationsToggle}
                            trackColor={{ false: colors.switchTrackOff, true: colors.green }}
                            thumbColor={notificationsEnabled ? colors.charcoal : '#f4f3f4'}
                        />
                    </View>

                    <View style={[styles.settingCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                        <View style={[styles.settingIconContainer, { backgroundColor: colors.iconBadge }]}>
                            <Ionicons name="volume-high-outline" size={20} color={colors.text} />
                        </View>
                        <View style={styles.settingTextContainer}>
                            <Text style={[styles.settingLabel, { color: colors.text }]}>Sound Effects</Text>
                            <Text style={[styles.settingDescription, { color: colors.text }]}>Timer and sounds</Text>
                        </View>
                        <Switch
                            value={soundEnabled}
                            onValueChange={handleSoundToggle}
                            trackColor={{ false: colors.switchTrackOff, true: colors.green }}
                            thumbColor={soundEnabled ? colors.charcoal : '#f4f3f4'}
                        />
                    </View>

                    <View style={[styles.settingCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                        <View style={[styles.settingIconContainer, { backgroundColor: colors.iconBadge }]}>
                            <Ionicons name="moon-outline" size={20} color={colors.text} />
                        </View>
                        <View style={styles.settingTextContainer}>
                            <Text style={[styles.settingLabel, { color: colors.text }]}>Dark Mode</Text>
                            <Text style={[styles.settingDescription, { color: colors.text }]}>Switch to dark theme</Text>
                        </View>
                        <Switch
                            value={isDark}
                            onValueChange={toggleTheme}
                            trackColor={{ false: colors.switchTrackOff, true: colors.green }}
                            thumbColor={isDark ? colors.charcoal : '#f4f3f4'}
                        />
                    </View>
                </View>

                {/* Study Settings */}
                <View style={styles.sectionContainer}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>Study Settings</Text>

                    <TouchableOpacity
                        style={[styles.settingCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
                        onPress={() => pushOnce('/autoStartTimers')}
                    >
                        <View style={[styles.settingIconContainer, { backgroundColor: colors.iconBadge }]}>
                            <MaterialIcons name="free-breakfast" size={20} color={colors.text} />
                        </View>
                        <View style={styles.settingTextContainer}>
                            <Text style={[styles.settingLabel, { color: colors.text }]}>Pomodoro Settings</Text>
                            <Text style={[styles.settingDescription, { color: colors.text }]}>Configure settings to your liking</Text>
                        </View>
                        <MaterialIcons name="chevron-right" size={24} color={colors.text} style={{ opacity: 0.4 }} />
                    </TouchableOpacity>

                    <TouchableOpacity style={[styles.settingCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                        <View style={[styles.settingIconContainer, { backgroundColor: colors.iconBadge }]}>
                            <MaterialIcons name="psychology" size={20} color={colors.text} />
                        </View>
                        <View style={styles.settingTextContainer}>
                            <Text style={[styles.settingLabel, { color: colors.text }]}>Study Goals <Text style={{fontFamily: 'PlayfairDisplay_400Regular_Italic', fontSize: 15}}>(Coming soon)</Text></Text>
                            <Text style={[styles.settingDescription, { color: colors.text }]}>Set daily and weekly goals</Text>
                        </View>
                        <MaterialIcons name="chevron-right" size={24} color={colors.text} style={{ opacity: 0.4 }} />
                    </TouchableOpacity>
                </View>

                {/* Account & Support */}
                <View style={styles.sectionContainer}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>Privacy & Support</Text>


                    <TouchableOpacity
                        style={[styles.settingCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
                        onPress={() => pushOnce('/privacySecurity')}
                    >
                        <View style={[styles.settingIconContainer, { backgroundColor: colors.iconBadge }]}>
                            <Feather name="shield" size={20} color={colors.text} />
                        </View>
                        <View style={styles.settingTextContainer}>
                            <Text style={[styles.settingLabel, { color: colors.text }]}>Privacy & Security</Text>
                            <Text style={[styles.settingDescription, { color: colors.text }]}>Control your data</Text>
                        </View>
                        <MaterialIcons name="chevron-right" size={24} color={colors.text} style={{ opacity: 0.4 }} />
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.settingCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
                        onPress={() => pushOnce('/helpSupport')}
                    >
                        <View style={[styles.settingIconContainer, { backgroundColor: colors.iconBadge }]}>
                            <Feather name="help-circle" size={20} color={colors.text} />
                        </View>
                        <View style={styles.settingTextContainer}>
                            <Text style={[styles.settingLabel, { color: colors.text }]}>Help & Support</Text>
                            <Text style={[styles.settingDescription, { color: colors.text }]}>FAQ, contact developer, report bugs</Text>
                        </View>
                        <MaterialIcons name="chevron-right" size={24} color={colors.text} style={{ opacity: 0.4 }} />
                    </TouchableOpacity>

                    <TouchableOpacity
                        style={[styles.settingCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}
                        onPress={() => pushOnce('/about')}
                    >
                        <View style={[styles.settingIconContainer, { backgroundColor: colors.iconBadge }]}>
                            <Feather name="info" size={20} color={colors.text} />
                        </View>
                        <View style={styles.settingTextContainer}>
                            <Text style={[styles.settingLabel, { color: colors.text }]}>About</Text>
                            <Text style={[styles.settingDescription, { color: colors.text }]}>App version and info</Text>
                        </View>
                        <MaterialIcons name="chevron-right" size={24} color={colors.text} style={{ opacity: 0.4 }} />
                    </TouchableOpacity>
                </View>

                {/* Logout Button */}
                <View style={styles.logoutContainer}>
                    <OrganicCard 
                        title="Log Out"
                        color={isDark ? colors.charcoal : organicTheme.charcoal}
                        textColor={isDark ? colors.textOnDark : organicTheme.bone}
                        height={55}
                        borderRadius={20}
                        fontSize={17}
                        showArrow={false}
                        onPress={handleLogout}
                        icon={<MaterialIcons name="logout" size={20} color={isDark ? colors.textOnDark : organicTheme.bone} />}
                    />
                </View>
            </ScrollView>
        </LinearGradient>
    );
}

/**
 * StyleSheet for the Settings screen
 * 
 * Organized into sections:
 * - Container & Layout: Base container styles
 * - Header: Hero section with title
 * - Section: Content grouping styles
 * - Setting Cards: Individual setting item styles
 * - Logout: Logout button container
 */
const styles = StyleSheet.create({
    // ============================================
    // CONTAINER & LAYOUT STYLES
    // ============================================
    
    // Main container fills the screen
    container: {
        flex: 1,
    },
    // Scrollable content wrapper
    scrollView: {
        flex: 1,
    },
    
    // ============================================
    // HEADER SECTION STYLES
    // ============================================
    
    // Hero header with page title
    headerSection: {
        paddingHorizontal: 24,
        paddingBottom: 20,
    },
    tagContainer: {
        borderWidth: 1,
        borderColor: 'rgba(44, 62, 80, 0.1)',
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
        fontSize: 25,
        fontFamily: 'PlayfairDisplay_400Regular',
        color: organicTheme.dark,
        lineHeight: 30,
    },
    heroTitleItalic: {
        fontFamily: 'PlayfairDisplay_400Regular_Italic',
        fontSize: 25,
    },
    // Descriptive subtitle text
    heroSubtitle: {
        fontSize: 15,
        fontFamily: 'Lato_400Regular',
        color: organicTheme.dark,
        opacity: 0.6,           // Subtle secondary text
        marginTop: 8,
        lineHeight: 22,
    },
    
    // ============================================
    // SECTION CONTAINER STYLES
    // ============================================
    
    // Container for grouped settings
    sectionContainer: {
        paddingHorizontal: 24,
        paddingTop: 20,
    },
    // Section header text (e.g., "General", "Study Settings")
    sectionTitle: {
        fontSize: 18,
        fontFamily: 'PlayfairDisplay_400Regular_Italic',
        color: organicTheme.dark,
        marginBottom: 15,
    },
    
    // ============================================
    // SETTING CARD STYLES (Glass-morphism effect)
    // ============================================
    
    // Individual setting item card with semi-transparent background
    settingCard: {
        backgroundColor: 'rgba(255, 255, 255, 0.55)',
        borderWidth: 1,
        borderColor: 'rgba(44, 62, 80, 0.08)',
        borderRadius: 18,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    settingIconContainer: {
        width: 40,
        height: 40,
        borderRadius: 12,
        backgroundColor: 'rgba(255, 255, 255, 0.6)',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 14,
    },
    settingTextContainer: {
        flex: 1,
    },
    settingLabel: {
        fontSize: 16,
        fontFamily: 'Lato_400Regular',
        fontWeight: '600',
        color: organicTheme.dark,
    },
    // Brief explanation of what the setting does
    settingDescription: {
        fontSize: 12,
        fontFamily: 'Lato_400Regular',
        color: organicTheme.dark,
        opacity: 0.6,
        marginTop: 2,
    },
    helpCard: {
        backgroundColor: 'rgba(255, 255, 255, 0.55)',
        borderWidth: 1,
        borderColor: 'rgba(44, 62, 80, 0.08)',
        borderRadius: 18,
        padding: 16,
        marginBottom: 12,
        gap: 12,
    },
    helpTitle: {
        fontSize: 17,
        fontFamily: 'PlayfairDisplay_400Regular_Italic',
        color: organicTheme.dark,
    },
    faqScroll: {
        maxHeight: 260,
    },
    faqItem: {
        marginBottom: 14,
        borderBottomWidth: StyleSheet.hairlineWidth,
        borderBottomColor: 'rgba(44, 62, 80, 0.12)',
        paddingBottom: 10,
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
        opacity: 0.78,
        lineHeight: 18,
    },
    helpButtonsRow: {
        gap: 10,
    },
    helpButton: {
        borderRadius: 14,
        paddingHorizontal: 14,
        paddingVertical: 12,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    helpButtonText: {
        fontSize: 14,
        fontFamily: 'Lato_400Regular',
        color: organicTheme.dark,
        fontWeight: '600',
    },
    supportNote: {
        fontSize: 11,
        fontFamily: 'Lato_400Regular',
        opacity: 0.65,
        lineHeight: 16,
    },
    
    // ============================================
    // LOGOUT BUTTON STYLES
    // ============================================
    
    // Container for the logout button with extra top spacing
    logoutContainer: {
        paddingHorizontal: 24,
        paddingTop: 30,
    },
});