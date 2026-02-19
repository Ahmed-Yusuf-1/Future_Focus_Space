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

import React from 'react';
import { useRouter } from 'expo-router';
// React Native core UI components for building the interface
import { Text, View, StyleSheet, ScrollView, StatusBar, TouchableOpacity, Image } from 'react-native';
// Linear gradient for smooth background color transitions
import { LinearGradient } from 'expo-linear-gradient';
// Safe area insets to handle notches and system UI on different devices
import { useSafeAreaInsets } from 'react-native-safe-area-context';
// Custom reusable card component and theme colors from main screen
import { OrganicCard, organicTheme } from './main';
// Firebase authentication to get current user data
import { auth } from '../../firebase/firebaseConfig';
// Icon libraries for various UI elements
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import AntDesign from '@expo/vector-icons/AntDesign';
import Ionicons from '@expo/vector-icons/Ionicons';
import Feather from '@expo/vector-icons/Feather';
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
    
    // Retrieve the currently authenticated user from Firebase
    const user = auth.currentUser;
    
    // Extract user details with fallback values if not available
    const displayName = user?.displayName || 'User';  // User's display name
    const email = user?.email || 'email@example.com';  // User's email address
    const photoURL = user?.photoURL || '';
    
    // Format the account creation date for display (e.g., "Jan 2024")
    const creationDate = user?.metadata?.creationTime 
        ? new Date(user.metadata.creationTime).toLocaleDateString('en-US', { 
            month: 'short', 
            year: 'numeric' 
          })
        : 'N/A';

    // Load custom Google Fonts asynchronously
    // Returns fontsLoaded boolean to track loading state
    const [fontsLoaded] = useFonts({
        PlayfairDisplay_400Regular,       // Elegant serif font for headings
        PlayfairDisplay_400Regular_Italic, // Italic variant for emphasis
        Lato_400Regular,                   // Clean sans-serif for body text
    });

    // Don't render anything until fonts are loaded to prevent FOUT (Flash of Unstyled Text)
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
                        <Text style={styles.tagText}>Your Profile</Text>
                    </View>
                    <Text style={styles.heroTitle}>
                        Hello,
                        <Text style={styles.heroTitleItalic}> {displayName.split(' ')[0]}</Text>
                    </Text>
                    <Text style={styles.heroSubtitle}>
                        Your learning journey, beautifully organized.
                    </Text>
                </View>

                {/* Profile Avatar Card */}
                <View style={styles.avatarSection}>
                    <View style={styles.avatarCard}>
                        <View style={styles.avatarIconContainer}>
                            {photoURL ? (
                                <Image source={{ uri: photoURL }} style={styles.avatarImage} />
                            ) : (
                                <MaterialIcons name="account-circle" size={70} color={organicTheme.dark} />
                            )}
                        </View>
                        <View style={styles.avatarInfo}>
                            <Text style={styles.avatarName}>{displayName}</Text>
                            <Text style={styles.avatarEmail}>{email}</Text>
                            <View style={styles.memberBadge}>
                                <Feather name="calendar" size={12} color={organicTheme.dark} />
                                <Text style={styles.memberSince}>Member since {creationDate}</Text>
                            </View>
                        </View>
                    </View>
                </View>

                {/* Stats Section */}
                <View style={styles.statsSection}>
                    <Text style={styles.sectionTitle}>Your Progress</Text>
                    <View style={styles.statsRow}>
                        <View style={[styles.statCard, { backgroundColor: organicTheme.green }]}>
                            <View style={styles.iconBadge}>
                                <AntDesign name="clock-circle" size={20} color={organicTheme.dark} />
                            </View>
                            <Text style={styles.statNumber}>0</Text>
                            <Text style={styles.statLabel}>Study Hours</Text>
                        </View>

                        <View style={[styles.statCard, { backgroundColor: organicTheme.beige }]}>
                            <View style={styles.iconBadge}>
                                <MaterialIcons name="local-fire-department" size={20} color={organicTheme.dark} />
                            </View>
                            <Text style={styles.statNumber}>0</Text>
                            <Text style={styles.statLabel}>Day Streak</Text>
                        </View>

                        <View style={[styles.statCard, { backgroundColor: organicTheme.blue }]}>
                            <View style={styles.iconBadge}>
                                <Ionicons name="trophy" size={20} color={organicTheme.dark} />
                            </View>
                            <Text style={styles.statNumber}>0</Text>
                            <Text style={styles.statLabel}>Achievements</Text>
                        </View>
                    </View>
                </View>

                {/* Account Info Section */}
                <View style={styles.sectionContainer}>
                    <Text style={styles.sectionTitle}>Account Information</Text>
                    
                    <View style={styles.infoCard}>
                        <View style={styles.infoIconContainer}>
                            <Feather name="user" size={18} color={organicTheme.dark} />
                        </View>
                        <View style={styles.infoTextContainer}>
                            <Text style={styles.infoLabel}>Full Name</Text>
                            <Text style={styles.infoValue}>{displayName}</Text>
                        </View>
                    </View>

                    <View style={styles.infoCard}>
                        <View style={styles.infoIconContainer}>
                            <Feather name="mail" size={18} color={organicTheme.dark} />
                        </View>
                        <View style={styles.infoTextContainer}>
                            <Text style={styles.infoLabel}>Email</Text>
                            <Text style={styles.infoValue}>{email}</Text>
                        </View>
                    </View>

                    <View style={styles.infoCard}>
                        <View style={styles.infoIconContainer}>
                            <Feather name="calendar" size={18} color={organicTheme.dark} />
                        </View>
                        <View style={styles.infoTextContainer}>
                            <Text style={styles.infoLabel}>Member Since</Text>
                            <Text style={styles.infoValue}>{creationDate}</Text>
                        </View>
                    </View>
                </View>

                {/* Quick Actions Section */}
                <View style={styles.sectionContainer}>
                    <Text style={styles.sectionTitle}>Quick Actions</Text>
                    
                    <View style={styles.actionsGrid}>
                        <OrganicCard 
                            title="Edit Profile"
                            color={organicTheme.green}
                            height={80}
                            width="48%"
                            borderRadius={20}
                            fontSize={15}
                            showArrow={false}
                            onPress={() => router.push('/editProfile')}
                            icon={<Feather name="edit-2" size={18} color={organicTheme.dark} />}
                        />

                        <OrganicCard 
                            title="Notifications"
                            color={organicTheme.beige}
                            height={80}
                            width="48%"
                            borderRadius={20}
                            fontSize={15}
                            showArrow={false}
                            onPress={() => {}}
                            icon={<Feather name="bell" size={18} color={organicTheme.dark} />}
                        />

                        <OrganicCard 
                            title="Achievements"
                            color={organicTheme.blue}
                            height={80}
                            width="48%"
                            borderRadius={20}
                            fontSize={15}
                            showArrow={false}
                            onPress={() => {}}
                            icon={<Feather name="award" size={18} color={organicTheme.dark} />}
                        />

                        <OrganicCard 
                            title="Help & Support"
                            color={organicTheme.charcoal}
                            textColor={organicTheme.bone}
                            height={80}
                            width="48%"
                            borderRadius={20}
                            fontSize={15}
                            showArrow={false}
                            onPress={() => {}}
                            icon={<Feather name="help-circle" size={18} color={organicTheme.bone} />}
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
        fontSize: 40,
        fontFamily: 'PlayfairDisplay_400Regular',
        color: organicTheme.dark,
        lineHeight: 50,
    },
    heroTitleItalic: {
        fontFamily: 'PlayfairDisplay_400Regular_Italic',
        fontSize: 40,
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
        padding: 20,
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
        marginBottom: 10,
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 12,
    },
    statCard: {
        flex: 1,
        borderRadius: 20,
        padding: 14,
        alignItems: 'center',
        justifyContent: 'center',
    },
    iconBadge: {
        backgroundColor: 'rgba(255,255,255,0.6)',
        padding: 8,
        borderRadius: 12,
    },
    statNumber: {
        fontSize: 24,
        fontFamily: 'PlayfairDisplay_400Regular',
        fontWeight: 'bold',
        color: organicTheme.dark,
        marginTop: 8,
    },
    // Label text describing each statistic
    statLabel: {
        fontSize: 11,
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
        marginBottom: 15,
    },
    // Info cards
    infoCard: {
        backgroundColor: 'rgba(255, 255, 255, 0.55)',
        borderWidth: 1,
        borderColor: 'rgba(44, 62, 80, 0.08)',
        borderRadius: 18,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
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
    
    // ============================================
    // QUICK ACTIONS GRID STYLES
    // ============================================
    
    // Grid layout for quick action buttons (2x2 layout)
    actionsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'space-between',
        gap: 12,
    },
});