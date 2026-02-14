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
import { OrganicCard, organicTheme } from './main';
// Firebase authentication instance
import { auth } from '../../firebase/firebaseConfig';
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

/**
 * Main Settings component that renders the settings page.
 * Manages toggle states for various app preferences.
 */
export default function Settings() {
    // Get safe area insets for proper padding on devices with notches
    const insets = useSafeAreaInsets();
    
    // Expo Router hook for programmatic navigation
    const router = useRouter();
    
    // ============================================
    // STATE MANAGEMENT FOR SETTINGS TOGGLES
    // ============================================
    
    // Toggle state for push notifications (default: enabled)
    const [notificationsEnabled, setNotificationsEnabled] = useState(true);
    
    // Toggle state for sound effects on timers and notifications (default: enabled)
    const [soundEnabled, setSoundEnabled] = useState(true);
    
    // Toggle state for dark mode theme (default: disabled)
    const [darkModeEnabled, setDarkModeEnabled] = useState(false);
    
    // Toggle state for auto-starting break timers (default: enabled)
    const [autoBreakEnabled, setAutoBreakEnabled] = useState(true);

    // Load custom Google Fonts asynchronously
    const [fontsLoaded] = useFonts({
        PlayfairDisplay_400Regular,       // Serif font for headings
        PlayfairDisplay_400Regular_Italic, // Italic variant
        Lato_400Regular,                   // Sans-serif for body
    });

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

    // Wait for fonts to load before rendering
    if (!fontsLoaded) {
        return null;
    }

    return (
        <LinearGradient
            colors={[organicTheme.bone, '#EAE6DA']}
            style={styles.container}
        >
            <StatusBar barStyle="dark-content" />
            <ScrollView 
                style={styles.scrollView}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 40 }}
            >
                {/* Header Section */}
                <View style={[styles.headerSection, { paddingTop: insets.top + 20 }]}>
                    <View style={styles.tagContainer}>
                        <Text style={styles.tagText}>Preferences</Text>
                    </View>
                    <Text style={styles.heroTitle}>
                        Your{'\n'}
                        <Text style={styles.heroTitleItalic}>Settings</Text>
                    </Text>
                    <Text style={styles.heroSubtitle}>
                        Customize your learning experience to match your style.
                    </Text>
                </View>

                {/* General Settings */}
                <View style={styles.sectionContainer}>
                    <Text style={styles.sectionTitle}>General</Text>

                    <View style={styles.settingCard}>
                        <View style={styles.settingIconContainer}>
                            <Ionicons name="notifications-outline" size={20} color={organicTheme.dark} />
                        </View>
                        <View style={styles.settingTextContainer}>
                            <Text style={styles.settingLabel}>Notifications</Text>
                            <Text style={styles.settingDescription}>Enable push notifications</Text>
                        </View>
                        <Switch
                            value={notificationsEnabled}
                            onValueChange={setNotificationsEnabled}
                            trackColor={{ false: 'rgba(44, 62, 80, 0.1)', true: organicTheme.green }}
                            thumbColor={notificationsEnabled ? organicTheme.charcoal : '#f4f3f4'}
                        />
                    </View>

                    <View style={styles.settingCard}>
                        <View style={styles.settingIconContainer}>
                            <Ionicons name="volume-high-outline" size={20} color={organicTheme.dark} />
                        </View>
                        <View style={styles.settingTextContainer}>
                            <Text style={styles.settingLabel}>Sound Effects</Text>
                            <Text style={styles.settingDescription}>Timer and notification sounds</Text>
                        </View>
                        <Switch
                            value={soundEnabled}
                            onValueChange={setSoundEnabled}
                            trackColor={{ false: 'rgba(44, 62, 80, 0.1)', true: organicTheme.green }}
                            thumbColor={soundEnabled ? organicTheme.charcoal : '#f4f3f4'}
                        />
                    </View>

                    <View style={styles.settingCard}>
                        <View style={styles.settingIconContainer}>
                            <Ionicons name="moon-outline" size={20} color={organicTheme.dark} />
                        </View>
                        <View style={styles.settingTextContainer}>
                            <Text style={styles.settingLabel}>Dark Mode</Text>
                            <Text style={styles.settingDescription}>Switch to dark theme</Text>
                        </View>
                        <Switch
                            value={darkModeEnabled}
                            onValueChange={setDarkModeEnabled}
                            trackColor={{ false: 'rgba(44, 62, 80, 0.1)', true: organicTheme.green }}
                            thumbColor={darkModeEnabled ? organicTheme.charcoal : '#f4f3f4'}
                        />
                    </View>
                </View>

                {/* Study Settings */}
                <View style={styles.sectionContainer}>
                    <Text style={styles.sectionTitle}>Study Settings</Text>

                    <View style={styles.settingCard}>
                        <View style={styles.settingIconContainer}>
                            <MaterialIcons name="free-breakfast" size={20} color={organicTheme.dark} />
                        </View>
                        <View style={styles.settingTextContainer}>
                            <Text style={styles.settingLabel}>Auto Start Breaks</Text>
                            <Text style={styles.settingDescription}>Automatically start break timers</Text>
                        </View>
                        <Switch
                            value={autoBreakEnabled}
                            onValueChange={setAutoBreakEnabled}
                            trackColor={{ false: 'rgba(44, 62, 80, 0.1)', true: organicTheme.green }}
                            thumbColor={autoBreakEnabled ? organicTheme.charcoal : '#f4f3f4'}
                        />
                    </View>

                    <TouchableOpacity style={styles.settingCard}>
                        <View style={styles.settingIconContainer}>
                            <Ionicons name="timer-outline" size={20} color={organicTheme.dark} />
                        </View>
                        <View style={styles.settingTextContainer}>
                            <Text style={styles.settingLabel}>Timer Duration</Text>
                            <Text style={styles.settingDescription}>Set default timer length</Text>
                        </View>
                        <MaterialIcons name="chevron-right" size={24} color={organicTheme.dark} style={{ opacity: 0.4 }} />
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.settingCard}>
                        <View style={styles.settingIconContainer}>
                            <MaterialIcons name="psychology" size={20} color={organicTheme.dark} />
                        </View>
                        <View style={styles.settingTextContainer}>
                            <Text style={styles.settingLabel}>Study Goals</Text>
                            <Text style={styles.settingDescription}>Set daily and weekly goals</Text>
                        </View>
                        <MaterialIcons name="chevron-right" size={24} color={organicTheme.dark} style={{ opacity: 0.4 }} />
                    </TouchableOpacity>
                </View>

                {/* Account & Support */}
                <View style={styles.sectionContainer}>
                    <Text style={styles.sectionTitle}>Account & Support</Text>

                    <TouchableOpacity style={styles.settingCard}>
                        <View style={styles.settingIconContainer}>
                            <Feather name="user" size={20} color={organicTheme.dark} />
                        </View>
                        <View style={styles.settingTextContainer}>
                            <Text style={styles.settingLabel}>Account Settings</Text>
                            <Text style={styles.settingDescription}>Manage your account</Text>
                        </View>
                        <MaterialIcons name="chevron-right" size={24} color={organicTheme.dark} style={{ opacity: 0.4 }} />
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.settingCard}>
                        <View style={styles.settingIconContainer}>
                            <Feather name="shield" size={20} color={organicTheme.dark} />
                        </View>
                        <View style={styles.settingTextContainer}>
                            <Text style={styles.settingLabel}>Privacy & Security</Text>
                            <Text style={styles.settingDescription}>Control your data</Text>
                        </View>
                        <MaterialIcons name="chevron-right" size={24} color={organicTheme.dark} style={{ opacity: 0.4 }} />
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.settingCard}>
                        <View style={styles.settingIconContainer}>
                            <Feather name="help-circle" size={20} color={organicTheme.dark} />
                        </View>
                        <View style={styles.settingTextContainer}>
                            <Text style={styles.settingLabel}>Help & Support</Text>
                            <Text style={styles.settingDescription}>Get help and contact us</Text>
                        </View>
                        <MaterialIcons name="chevron-right" size={24} color={organicTheme.dark} style={{ opacity: 0.4 }} />
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.settingCard}>
                        <View style={styles.settingIconContainer}>
                            <Feather name="info" size={20} color={organicTheme.dark} />
                        </View>
                        <View style={styles.settingTextContainer}>
                            <Text style={styles.settingLabel}>About</Text>
                            <Text style={styles.settingDescription}>App version and info</Text>
                        </View>
                        <MaterialIcons name="chevron-right" size={24} color={organicTheme.dark} style={{ opacity: 0.4 }} />
                    </TouchableOpacity>
                </View>

                {/* Logout Button */}
                <View style={styles.logoutContainer}>
                    <OrganicCard 
                        title="Log Out"
                        color={organicTheme.charcoal}
                        textColor={organicTheme.bone}
                        height={55}
                        borderRadius={20}
                        fontSize={17}
                        showArrow={false}
                        onPress={handleLogout}
                        icon={<MaterialIcons name="logout" size={20} color={organicTheme.bone} />}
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
        fontSize: 38,
        fontFamily: 'PlayfairDisplay_400Regular',
        color: organicTheme.dark,
        lineHeight: 44,
    },
    heroTitleItalic: {
        fontFamily: 'PlayfairDisplay_400Regular_Italic',
        fontSize: 46,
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
    
    // ============================================
    // LOGOUT BUTTON STYLES
    // ============================================
    
    // Container for the logout button with extra top spacing
    logoutContainer: {
        paddingHorizontal: 24,
        paddingTop: 30,
    },
});