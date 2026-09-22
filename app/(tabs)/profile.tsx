/**
 * Profile Screen Component
 * 
 * This screen displays the user's profile information including:
 * - User avatar and basic info (name, email, member since date)
 * - Study progress statistics (hours, streak, achievements)
 * - Account information details
 * - Quick action buttons for common profile tasks
 * 
 * The design follows an organic, soft aesthetic with glass-morphism effects.
 */

import React, { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
// React Native core UI components for building the interface
import { Text, View, StyleSheet, ScrollView, StatusBar, TouchableOpacity, Image } from 'react-native';
// Linear gradient for smooth background color transitions
import { LinearGradient } from 'expo-linear-gradient';
// Safe area insets to handle notches and system UI on different devices
import { useSafeAreaInsets } from 'react-native-safe-area-context';
// Custom reusable card component and theme colors from main screen
import { OrganicCard, organicTheme } from '../../components/OrganicCard';
// Firebase authentication to get current user data
import { auth } from '../../firebase/firebaseConfig';
// Icon libraries for various UI elements
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import AntDesign from '@expo/vector-icons/AntDesign';
import Ionicons from '@expo/vector-icons/Ionicons';
import Feather from '@expo/vector-icons/Feather';
import { useTheme } from '../../components/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { POMODORO_TOTAL_MINUTES_KEY } from '../../components/usePomodoro';
import { useIsFocused } from 'expo-router/react-navigation';
import { getLaunchStreak } from '../../components/launchStreak';
import { useNavigationGuard } from '../../components/useNavigationGuard';
// Custom Google Fonts for elegant typography
import { useFonts, PlayfairDisplay_400Regular, PlayfairDisplay_400Regular_Italic } from '@expo-google-fonts/playfair-display';
import { Lato_400Regular } from '@expo-google-fonts/lato';

/**
 * Main Profile component that renders the user's profile page.
 * Uses Firebase auth to retrieve current user information.
 */
export default function Profile() {
    // Get safe area insets for proper padding on devices with notches/rounded corners
    const insets = useSafeAreaInsets();
    const router = useRouter();
    const runGuardedNavigation = useNavigationGuard();
    const { colors } = useTheme();
    const isFocused = useIsFocused();
    const [profileOpenedAt, setProfileOpenedAt] = useState(() => Date.now());
    
    // Retrieve the currently authenticated user from Firebase
    const user = auth.currentUser;
    
    // Extract user details with fallback values if not available
    const displayName = user?.displayName || 'User';  // User's display name
    const email = user?.email || 'email@example.com';  // User's email address
    const photoURL = user?.photoURL || '';
    const hasName = !!user?.displayName;
    const hasEmail = !!user?.email;
    const hasPhoto = !!user?.photoURL;
    
    // Format the account creation date for display (e.g., "Jan 2024")
    const creationDate = user?.metadata?.creationTime 
        ? new Date(user.metadata.creationTime).toLocaleDateString('en-US', { 
            month: 'short', 
            year: 'numeric' 
          })
        : 'N/A';

        const accountCreatedAt = user?.metadata?.creationTime ? new Date(user.metadata.creationTime) : null;
        const daysSinceJoin = accountCreatedAt
                ? Math.max(1, Math.floor((profileOpenedAt - accountCreatedAt.getTime()) / (1000 * 60 * 60 * 24)))
                : 0;

        const profileStrength = Math.round(((Number(hasName) + Number(hasEmail) + Number(hasPhoto)) / 3) * 100);
        const isNewMember = daysSinceJoin > 0 && daysSinceJoin <= 14;
        const pushOnce = (route: string) => runGuardedNavigation(() => router.push(route as any));

        const recommendation = profileStrength < 100
                ? {
                        title: 'Complete your profile',
                        subtitle: 'Add missing details to get better personalization and reminders.',
                        cta: 'Update Profile',
                        action: () => pushOnce('/editProfile'),
                    }
                : isNewMember
                ? {
                        title: 'Build your learning rhythm',
                        subtitle: 'Start with Active Recall to lock in today\'s key ideas quickly.',
                        cta: 'Start Active Recall',
                        action: () => pushOnce('/activeRecall'),
                    }
                : {
                        title: 'Maintain your momentum',
                        subtitle: 'Run one focused Pomodoro block to keep consistency high.',
                        cta: 'Start Pomodoro',
                        action: () => pushOnce('/pomodoro'),
                    };

    // Load custom Google Fonts asynchronously
    // Returns fontsLoaded boolean to track loading state
    const [fontsLoaded] = useFonts({
        PlayfairDisplay_400Regular,       // Elegant serif font for headings
        PlayfairDisplay_400Regular_Italic, // Italic variant for emphasis
        Lato_400Regular,                   // Clean sans-serif for body text
    });
    const [pomodoroHours, setPomodoroHours] = useState(0);
    const [dayStreak, setDayStreak] = useState(0);

    useEffect(() => {
        if (!isFocused) return;

        const loadProfileStats = async () => {
            try {
                const [savedMinutes, storedStreak] = await Promise.all([
                    AsyncStorage.getItem(POMODORO_TOTAL_MINUTES_KEY),
                    getLaunchStreak(user?.uid),
                ]);
                setProfileOpenedAt(Date.now());
                const totalMinutes = savedMinutes ? Number(savedMinutes) : 0;
                setPomodoroHours(totalMinutes / 60);
                setDayStreak(storedStreak);
            } catch {
                setPomodoroHours(0);
                setDayStreak(0);
            }
        };

        loadProfileStats();
    }, [isFocused, user?.uid]);

    // Don't render anything until fonts are loaded to prevent FOUT (Flash of Unstyled Text)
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
            >
                {/* Header Section */}
                <View style={[styles.headerSection, { paddingTop: insets.top + 20 }]}>
                    <View style={[styles.tagContainer, { borderColor: colors.tagBorder }]}>
                        <Text style={[styles.tagText, { color: colors.text }]}>Your Profile</Text>
                    </View>
                    <Text style={[styles.heroTitle, { color: colors.text }]}>
                        Hello,
                        <Text style={styles.heroTitleItalic}> {displayName.split(' ')[0]}</Text>
                    </Text>
                    <Text style={[styles.heroSubtitle, { color: colors.text }]}>
                        Your learning journey, beautifully organized.
                    </Text>
                </View>

                {/* Profile Avatar Card */}
                <View style={styles.avatarSection}>
                    <View style={[styles.avatarCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                        <View style={[styles.avatarIconContainer, { backgroundColor: colors.iconBadge }]}>
                            {photoURL ? (
                                <Image source={{ uri: photoURL }} style={styles.avatarImage} />
                            ) : (
                                <MaterialIcons name="account-circle" size={70} color={colors.text} />
                            )}
                        </View>
                        <View style={styles.avatarInfo}>
                            <Text style={[styles.avatarName, { color: colors.text }]}>{displayName}</Text>
                            <Text style={[styles.avatarEmail, { color: colors.text }]}>{email}</Text>
                            <View style={[styles.memberBadge, { backgroundColor: colors.iconBadge }]}>
                                <Feather name="calendar" size={12} color={colors.text} />
                                <Text style={[styles.memberSince, { color: colors.text }]}>Member since {creationDate}</Text>
                            </View>
                        </View>
                    </View>
                </View>

                {/* Stats Section */}
                <View style={styles.statsSection}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>Your Progress</Text>
                    <View style={styles.statsRow}>
                        <View style={[styles.statCard, { backgroundColor: colors.green }]}>
                            <View style={[styles.iconBadge, { backgroundColor: colors.iconBadge }]}>
                                <AntDesign name="clock-circle" size={15} color={colors.text} />
                            </View>
                            <Text style={[styles.statNumber, { color: colors.text }]}>{pomodoroHours.toFixed(1)}</Text>
                            <Text style={[styles.statLabel, { color: colors.text }]}>Pomodoro Hours</Text>
                        </View>

                        <View style={[styles.statCard, { backgroundColor: colors.beige }]}>
                            <View style={[styles.iconBadge, { backgroundColor: colors.iconBadge }]}>
                                <MaterialIcons name="local-fire-department" size={15} color={colors.text} />
                            </View>
                            <Text style={[styles.statNumber, { color: colors.text }]}>{dayStreak}</Text>
                            <Text style={[styles.statLabel, { color: colors.text }]}>Day Streak</Text>
                        </View>

                        <View style={[styles.statCard, { backgroundColor: colors.blue }]}>
                            <View style={[styles.iconBadge, { backgroundColor: colors.iconBadge }]}>
                                <Ionicons name="trophy" size={15} color={colors.text} />
                            </View>
                            <Text style={[styles.statNumber, { color: colors.text }]}>0</Text>
                            <Text style={[styles.statLabel, { color: colors.text }]}>Achievements</Text>
                        </View>
                    </View>
                </View>

                {/* Personalized Insights Section */}
                <View style={styles.sectionContainer}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>Personal Insights</Text>

                    <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                        <View style={[styles.infoIconContainer, { backgroundColor: colors.iconBadge }]}>
                            <Feather name="bar-chart-2" size={18} color={colors.text} />
                        </View>
                        <View style={styles.infoTextContainer}>
                            <Text style={[styles.infoLabel, { color: colors.text }]}>Profile Strength</Text>
                            <Text style={[styles.infoValue, { color: colors.text }]}>{profileStrength}% complete</Text>
                            <Text style={[styles.infoHint, { color: colors.text }]}>Member for {daysSinceJoin || 'N/A'} day{daysSinceJoin === 1 ? '' : 's'} • Joined {creationDate}</Text>
                        </View>
                    </View>

                    <View style={[styles.infoCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                        <View style={[styles.infoIconContainer, { backgroundColor: colors.iconBadge }]}>
                            <Feather name="zap" size={18} color={colors.text} />
                        </View>
                        <View style={styles.infoTextContainer}>
                            <Text style={[styles.infoLabel, { color: colors.text }]}>Recommended Next Step</Text>
                            <Text style={[styles.infoValue, { color: colors.text }]}>{recommendation.title}</Text>
                            <Text style={[styles.infoHint, { color: colors.text }]}>{recommendation.subtitle}</Text>

                            <TouchableOpacity
                                onPress={recommendation.action}
                                style={[styles.recommendationButton, { backgroundColor: colors.iconBadge }]}
                            >
                                <Text style={[styles.recommendationButtonText, { color: colors.text }]}>{recommendation.cta}</Text>
                                <Feather name="arrow-up-right" size={14} color={colors.text} />
                            </TouchableOpacity>
                        </View>
                    </View>
                </View>

                {/* Quick Actions Section */}
                <View style={styles.sectionContainer}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>Account & Achievements</Text>
                    
                    <View style={styles.actionsGrid}>
                        <OrganicCard 
                            title="Edit Profile"
                            color={colors.green}
                            height={60}
                            width="48%"
                            borderRadius={20}
                            fontSize={15}
                            showArrow={false}
                            onPress={() => pushOnce('/editProfile')}
                            icon={<Feather name="edit-2" size={18} color={colors.text} />}
                        />

                        <OrganicCard 
                            title="Achievements"
                            color={colors.blue}
                            height={60}
                            width="48%"
                            borderRadius={20}
                            fontSize={15}
                            showArrow={false}
                            onPress={() => {}}
                            icon={<Feather name="award" size={18} color={colors.text} />}
                        />

                        
                    </View>
                </View>
            </ScrollView>
        </LinearGradient>
    );
}

/**
 * StyleSheet for the Profile screen
 * 
 * Organized into sections:
 * - Container & Layout: Base container styles
 * - Header: Hero section with title and subtitle
 * - Avatar: Profile picture and user info card
 * - Stats: Progress statistics display
 * - Info Cards: Account information items
 * - Actions Grid: Quick action buttons
 */
const styles = StyleSheet.create({
    // ============================================
    // CONTAINER & LAYOUT STYLES
    // ============================================
    
    // Main container that fills the screen
    container: {
        flex: 1,
    },
    // Scrollable content area
    scrollView: {
        flex: 1,
    },
    
    // ============================================
    // HEADER SECTION STYLES
    // ============================================
    
    // Hero header area with gradient background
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
    // Smaller descriptive text below the main title
    heroSubtitle: {
        fontSize: 15,
        fontFamily: 'Lato_400Regular',
        color: organicTheme.dark,
        opacity: 0.6,           // Subtle appearance for secondary text
        marginTop: 8,
        lineHeight: 22,
    },
    
    // ============================================
    // AVATAR SECTION STYLES
    // ============================================
    
    // Container for the profile avatar card
    avatarSection: {
        paddingHorizontal: 24,
        marginBottom: 20,
    },
    avatarCard: {
        backgroundColor: 'rgba(255, 255, 255, 0.55)',
        borderWidth: 1,
        borderColor: 'rgba(44, 62, 80, 0.08)',
        borderRadius: 24,
        padding: 15,
        flexDirection: 'row',
        alignItems: 'center',
    },
    avatarIconContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: 'rgba(255, 255, 255, 0.6)',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 16,
        overflow: 'hidden',
    },
    avatarImage: {
        width: '100%',
        height: '100%',
    },
    avatarInfo: {
        flex: 1,
    },
    avatarName: {
        fontSize: 20,
        fontFamily: 'PlayfairDisplay_400Regular',
        color: organicTheme.dark,
    },
    avatarEmail: {
        fontSize: 14,
        fontFamily: 'Lato_400Regular',
        color: organicTheme.dark,
        opacity: 0.6,
        marginTop: 4,
    },
    memberBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        marginTop: 8,
        backgroundColor: 'rgba(255, 255, 255, 0.5)',
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 12,
        alignSelf: 'flex-start',
    },
    // Text showing membership duration
    memberSince: {
        fontSize: 11,
        fontFamily: 'Lato_400Regular',
        color: organicTheme.dark,
        opacity: 0.7,
    },
    
    // ============================================
    // STATISTICS SECTION STYLES
    // ============================================
    
    // Container for progress statistics
    statsSection: {
        paddingHorizontal: 24,
        marginBottom: 7,
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 10,
    },
    statCard: {
        flex: 1,
        borderRadius: 20,
        padding: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    iconBadge: {
        backgroundColor: 'rgba(255,255,255,0.6)',
        padding: 8,
        borderRadius: 12,
    },
    statNumber: {
        fontSize: 22,
        fontFamily: 'PlayfairDisplay_400Regular',
        fontWeight: 'bold',
        color: organicTheme.dark,
        marginTop: 8,
    },
    // Label text describing each statistic
    statLabel: {
        fontSize: 10,
        fontFamily: 'Lato_400Regular',
        color: organicTheme.dark,
        marginTop: 4,
        textAlign: 'center',
        opacity: 0.7,
    },
    
    // ============================================
    // SECTION & INFO CARD STYLES
    // ============================================
    
    // Generic container for content sections
    sectionContainer: {
        paddingHorizontal: 24,
        paddingTop: 20,
    },
    sectionTitle: {
        fontSize: 18,
        fontFamily: 'PlayfairDisplay_400Regular_Italic',
        color: organicTheme.dark,
        marginBottom: 12,
    },
    // Info cards
    infoCard: {
        backgroundColor: 'rgba(255, 255, 255, 0.55)',
        borderWidth: 1,
        borderColor: 'rgba(44, 62, 80, 0.08)',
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
        backgroundColor: 'rgba(255, 255, 255, 0.6)',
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
        opacity: 0.6,
    },
    // The actual value/data displayed in info cards
    infoValue: {
        fontSize: 16,
        fontFamily: 'Lato_400Regular',
        fontWeight: '500',
        color: organicTheme.dark,
        marginTop: 2,
    },
    infoHint: {
        fontSize: 12,
        fontFamily: 'Lato_400Regular',
        color: organicTheme.dark,
        opacity: 0.7,
        marginTop: 6,
        lineHeight: 18,
    },
    recommendationButton: {
        marginTop: 12,
        borderRadius: 10,
        paddingHorizontal: 12,
        paddingVertical: 8,
        alignSelf: 'flex-start',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    recommendationButtonText: {
        fontSize: 12,
        fontFamily: 'Lato_400Regular',
    },
    
    // ============================================
    // QUICK ACTIONS GRID STYLES
    // ============================================
    
    // Grid layout for quick action buttons (2x2 layout)
    actionsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        gap: 10,
    },
});
