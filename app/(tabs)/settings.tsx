import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Switch, StatusBar } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { OrganicCard, organicTheme } from './main';
import { auth } from '../../firebase/firebaseConfig';
import { signOut } from 'firebase/auth';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFonts, PlayfairDisplay_400Regular, PlayfairDisplay_400Regular_Italic } from '@expo-google-fonts/playfair-display';
import { Lato_400Regular } from '@expo-google-fonts/lato';

export default function Settings() {
    const insets = useSafeAreaInsets();
    const router = useRouter();
    const [notificationsEnabled, setNotificationsEnabled] = useState(true);
    const [soundEnabled, setSoundEnabled] = useState(true);
    const [darkModeEnabled, setDarkModeEnabled] = useState(false);
    const [autoBreakEnabled, setAutoBreakEnabled] = useState(true);

    // Load Fonts
    const [fontsLoaded] = useFonts({
        PlayfairDisplay_400Regular,
        PlayfairDisplay_400Regular_Italic,
        Lato_400Regular,
    });

    const handleLogout = async () => {
        try {
            await signOut(auth);
            router.replace('../signin');
        } catch (err) {
            console.error(err);
        }
    };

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

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    scrollView: {
        flex: 1,
    },
    // Header styles matching organic theme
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
    heroSubtitle: {
        fontSize: 15,
        fontFamily: 'Lato_400Regular',
        color: organicTheme.dark,
        opacity: 0.6,
        marginTop: 8,
        lineHeight: 22,
    },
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
    // Setting cards with organic styling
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
    settingDescription: {
        fontSize: 12,
        fontFamily: 'Lato_400Regular',
        color: organicTheme.dark,
        opacity: 0.6,
        marginTop: 2,
    },
    logoutContainer: {
        paddingHorizontal: 24,
        paddingTop: 30,
    },
});