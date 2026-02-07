import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { auth } from '../../firebase/firebaseConfig';
import { signOut } from 'firebase/auth';
import { useRouter } from 'expo-router';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import Feather from '@expo/vector-icons/Feather';
import Ionicons from '@expo/vector-icons/Ionicons';
import FontAwesome from '@expo/vector-icons/FontAwesome';

export default function Settings() {
    const router = useRouter();
    const [notificationsEnabled, setNotificationsEnabled] = useState(true);
    const [soundEnabled, setSoundEnabled] = useState(true);
    const [darkModeEnabled, setDarkModeEnabled] = useState(false);
    const [autoBreakEnabled, setAutoBreakEnabled] = useState(true);

    const handleLogout = async () => {
        try {
            await signOut(auth);
            router.replace('../signin');
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <SafeAreaView style={styles.container} edges={['left', 'right']}>
            <ScrollView 
                style={styles.scrollView}
                showsVerticalScrollIndicator={false}
            >
                {/* Header */}
                <LinearGradient
                    colors={['#74ddf0ea', '#40a7b9b4', '#21c5e2ff']}
                    style={styles.headerGradient}
                >
                    <Ionicons name="settings" size={50} color="#313030ff" />
                    <Text style={styles.headerTitle}>Settings</Text>
                    <Text style={styles.headerSubtitle}>Customize your experience</Text>
                </LinearGradient>

                {/* General Settings */}
                <View style={styles.sectionContainer}>
                    <Text style={styles.sectionTitle}>General</Text>

                    <View style={styles.settingCard}>
                        <View style={styles.settingCardShadow} />
                        <View style={styles.settingCardFace}>
                            <View style={styles.settingRow}>
                                <Ionicons name="notifications" size={22} color="#313030ff" />
                                <View style={styles.settingTextContainer}>
                                    <Text style={styles.settingLabel}>Notifications</Text>
                                    <Text style={styles.settingDescription}>Enable push notifications</Text>
                                </View>
                                <Switch
                                    value={notificationsEnabled}
                                    onValueChange={setNotificationsEnabled}
                                    trackColor={{ false: '#ccc', true: '#76dceeff' }}
                                    thumbColor={notificationsEnabled ? '#21c5e2ff' : '#f4f3f4'}
                                />
                            </View>
                        </View>
                    </View>

                    <View style={styles.settingCard}>
                        <View style={styles.settingCardShadow} />
                        <View style={styles.settingCardFace}>
                            <View style={styles.settingRow}>
                                <Ionicons name="volume-high" size={22} color="#313030ff" />
                                <View style={styles.settingTextContainer}>
                                    <Text style={styles.settingLabel}>Sound Effects</Text>
                                    <Text style={styles.settingDescription}>Timer and notification sounds</Text>
                                </View>
                                <Switch
                                    value={soundEnabled}
                                    onValueChange={setSoundEnabled}
                                    trackColor={{ false: '#ccc', true: '#76dceeff' }}
                                    thumbColor={soundEnabled ? '#21c5e2ff' : '#f4f3f4'}
                                />
                            </View>
                        </View>
                    </View>

                    <View style={styles.settingCard}>
                        <View style={styles.settingCardShadow} />
                        <View style={styles.settingCardFace}>
                            <View style={styles.settingRow}>
                                <Ionicons name="moon" size={22} color="#313030ff" />
                                <View style={styles.settingTextContainer}>
                                    <Text style={styles.settingLabel}>Dark Mode</Text>
                                    <Text style={styles.settingDescription}>Switch to dark theme</Text>
                                </View>
                                <Switch
                                    value={darkModeEnabled}
                                    onValueChange={setDarkModeEnabled}
                                    trackColor={{ false: '#ccc', true: '#76dceeff' }}
                                    thumbColor={darkModeEnabled ? '#21c5e2ff' : '#f4f3f4'}
                                />
                            </View>
                        </View>
                    </View>
                </View>

                {/* Study Settings */}
                <View style={styles.sectionContainer}>
                    <Text style={styles.sectionTitle}>Study Settings</Text>

                    <View style={styles.settingCard}>
                        <View style={styles.settingCardShadow} />
                        <View style={styles.settingCardFace}>
                            <View style={styles.settingRow}>
                                <MaterialIcons name="free-breakfast" size={22} color="#313030ff" />
                                <View style={styles.settingTextContainer}>
                                    <Text style={styles.settingLabel}>Auto Start Breaks</Text>
                                    <Text style={styles.settingDescription}>Automatically start break timers</Text>
                                </View>
                                <Switch
                                    value={autoBreakEnabled}
                                    onValueChange={setAutoBreakEnabled}
                                    trackColor={{ false: '#ccc', true: '#76dceeff' }}
                                    thumbColor={autoBreakEnabled ? '#21c5e2ff' : '#f4f3f4'}
                                />
                            </View>
                        </View>
                    </View>

                    <TouchableOpacity style={styles.settingCard}>
                        <View style={styles.settingCardShadow} />
                        <View style={styles.settingCardFace}>
                            <View style={styles.settingRow}>
                                <Ionicons name="timer" size={22} color="#313030ff" />
                                <View style={styles.settingTextContainer}>
                                    <Text style={styles.settingLabel}>Timer Duration</Text>
                                    <Text style={styles.settingDescription}>Set default timer length</Text>
                                </View>
                                <MaterialIcons name="chevron-right" size={24} color="#313030ff" />
                            </View>
                        </View>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.settingCard}>
                        <View style={styles.settingCardShadow} />
                        <View style={styles.settingCardFace}>
                            <View style={styles.settingRow}>
                                <MaterialIcons name="psychology" size={22} color="#313030ff" />
                                <View style={styles.settingTextContainer}>
                                    <Text style={styles.settingLabel}>Study Goals</Text>
                                    <Text style={styles.settingDescription}>Set daily and weekly goals</Text>
                                </View>
                                <MaterialIcons name="chevron-right" size={24} color="#313030ff" />
                            </View>
                        </View>
                    </TouchableOpacity>
                </View>

                {/* Account & Support */}
                <View style={styles.sectionContainer}>
                    <Text style={styles.sectionTitle}>Account & Support</Text>

                    <TouchableOpacity style={styles.settingCard}>
                        <View style={styles.settingCardShadow} />
                        <View style={styles.settingCardFace}>
                            <View style={styles.settingRow}>
                                <Feather name="user" size={22} color="#313030ff" />
                                <View style={styles.settingTextContainer}>
                                    <Text style={styles.settingLabel}>Account Settings</Text>
                                    <Text style={styles.settingDescription}>Manage your account</Text>
                                </View>
                                <MaterialIcons name="chevron-right" size={24} color="#313030ff" />
                            </View>
                        </View>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.settingCard}>
                        <View style={styles.settingCardShadow} />
                        <View style={styles.settingCardFace}>
                            <View style={styles.settingRow}>
                                <Feather name="shield" size={22} color="#313030ff" />
                                <View style={styles.settingTextContainer}>
                                    <Text style={styles.settingLabel}>Privacy & Security</Text>
                                    <Text style={styles.settingDescription}>Control your data</Text>
                                </View>
                                <MaterialIcons name="chevron-right" size={24} color="#313030ff" />
                            </View>
                        </View>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.settingCard}>
                        <View style={styles.settingCardShadow} />
                        <View style={styles.settingCardFace}>
                            <View style={styles.settingRow}>
                                <Feather name="help-circle" size={22} color="#313030ff" />
                                <View style={styles.settingTextContainer}>
                                    <Text style={styles.settingLabel}>Help & Support</Text>
                                    <Text style={styles.settingDescription}>Get help and contact us</Text>
                                </View>
                                <MaterialIcons name="chevron-right" size={24} color="#313030ff" />
                            </View>
                        </View>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.settingCard}>
                        <View style={styles.settingCardShadow} />
                        <View style={styles.settingCardFace}>
                            <View style={styles.settingRow}>
                                <Feather name="info" size={22} color="#313030ff" />
                                <View style={styles.settingTextContainer}>
                                    <Text style={styles.settingLabel}>About</Text>
                                    <Text style={styles.settingDescription}>App version and info</Text>
                                </View>
                                <MaterialIcons name="chevron-right" size={24} color="#313030ff" />
                            </View>
                        </View>
                    </TouchableOpacity>
                </View>

                {/* Logout Button */}
                <View style={styles.logoutContainer}>
                    <TouchableOpacity 
                        style={styles.logoutButton}
                        onPress={handleLogout}
                    >
                        <View style={styles.logoutButtonShadow} />
                        <View style={styles.logoutButtonFace}>
                            <MaterialIcons name="logout" size={22} color="#fff" />
                            <Text style={styles.logoutText}>Log Out</Text>
                        </View>
                    </TouchableOpacity>
                </View>

                {/* Padding at bottom */}
                <View style={{ height: 30 }} />
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    scrollView: {
        flex: 1,
    },
    headerGradient: {
        paddingVertical: 30,
        alignItems: 'center',
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: 'bold',
        color: '#313030ff',
        marginTop: 10,
    },
    headerSubtitle: {
        fontSize: 14,
        color: '#313030ff',
        marginTop: 5,
        opacity: 0.8,
    },
    sectionContainer: {
        paddingHorizontal: 20,
        paddingTop: 25,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#313030ff',
        marginBottom: 15,
    },
    settingCard: {
        width: '100%',
        height: 75,
        marginBottom: 12,
        position: 'relative',
    },
    settingCardShadow: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        borderRadius: 12,
        backgroundColor: '#21c5e2ff',
        transform: [{ translateY: 3 }, { translateX: 2 }],
    },
    settingCardFace: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        borderRadius: 12,
        backgroundColor: '#76dceeff',
        borderWidth: 0.5,
        borderColor: '#ccc',
        justifyContent: 'center',
        paddingHorizontal: 15,
    },
    settingRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    settingTextContainer: {
        marginLeft: 15,
        flex: 1,
    },
    settingLabel: {
        fontSize: 16,
        color: '#313030ff',
        fontWeight: '600',
    },
    settingDescription: {
        fontSize: 12,
        color: '#313030ff',
        opacity: 0.7,
        marginTop: 2,
    },
    logoutContainer: {
        paddingHorizontal: 20,
        paddingTop: 30,
        alignItems: 'center',
    },
    logoutButton: {
        width: '100%',
        height: 55,
        position: 'relative',
    },
    logoutButtonShadow: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        borderRadius: 15,
        backgroundColor: '#c93636',
        transform: [{ translateY: 4 }, { translateX: 3 }],
    },
    logoutButtonFace: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        borderRadius: 15,
        backgroundColor: '#e74c3c',
        borderWidth: 0.5,
        borderColor: '#ccc',
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 10,
    },
    logoutText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#fff',
    },
});