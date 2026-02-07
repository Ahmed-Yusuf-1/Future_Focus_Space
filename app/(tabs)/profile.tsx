import React from 'react';
import { Text, View, StyleSheet, ScrollView, Image, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { auth } from '../../firebase/firebaseConfig';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import AntDesign from '@expo/vector-icons/AntDesign';
import Ionicons from '@expo/vector-icons/Ionicons';
import Feather from '@expo/vector-icons/Feather';

export default function Profile() {
    const user = auth.currentUser;
    const displayName = user?.displayName || 'User';
    const email = user?.email || 'email@example.com';
    const creationDate = user?.metadata?.creationTime 
        ? new Date(user.metadata.creationTime).toLocaleDateString('en-US', { 
            month: 'short', 
            year: 'numeric' 
          })
        : 'N/A';

    return (
        <SafeAreaView style={styles.container} edges={['left', 'right']}>
            <ScrollView 
                style={styles.scrollView}
                showsVerticalScrollIndicator={false}
            >
                {/* Header Section with Profile Picture */}
                <LinearGradient
                    colors={['#74ddf0ea', '#40a7b9b4', '#21c5e2ff']}
                    style={styles.headerGradient}
                >
                    <View style={styles.profileImageContainer}>
                        <View style={styles.profileImageShadow}>
                            <View style={styles.profileImageWrapper}>
                                <MaterialIcons name="account-circle" size={100} color="#313030ff" />
                            </View>
                        </View>
                    </View>
                    <Text style={styles.userName}>{displayName}</Text>
                    <Text style={styles.userEmail}>{email}</Text>
                </LinearGradient>

                {/* Stats Section */}
                <View style={styles.statsContainer}>
                    <View style={styles.statCard}>
                        <View style={styles.statCardShadow} />
                        <View style={styles.statCardFace}>
                            <AntDesign name="clock-circle" size={32} color="#21c5e2ff" />
                            <Text style={styles.statNumber}>0</Text>
                            <Text style={styles.statLabel}>Study Hours</Text>
                        </View>
                    </View>

                    <View style={styles.statCard}>
                        <View style={styles.statCardShadow} />
                        <View style={styles.statCardFace}>
                            <MaterialIcons name="local-fire-department" size={32} color="#21c5e2ff" />
                            <Text style={styles.statNumber}>0</Text>
                            <Text style={styles.statLabel}>Day Streak</Text>
                        </View>
                    </View>

                    <View style={styles.statCard}>
                        <View style={styles.statCardShadow} />
                        <View style={styles.statCardFace}>
                            <Ionicons name="trophy" size={32} color="#21c5e2ff" />
                            <Text style={styles.statNumber}>0</Text>
                            <Text style={styles.statLabel}>Achievements</Text>
                        </View>
                    </View>
                </View>

                {/* Account Info Section */}
                <View style={styles.sectionContainer}>
                    <Text style={styles.sectionTitle}>Account Information</Text>
                    
                    <View style={styles.infoCard}>
                        <View style={styles.infoCardShadow} />
                        <View style={styles.infoCardFace}>
                            <View style={styles.infoRow}>
                                <Feather name="user" size={20} color="#313030ff" />
                                <View style={styles.infoTextContainer}>
                                    <Text style={styles.infoLabel}>Full Name</Text>
                                    <Text style={styles.infoValue}>{displayName}</Text>
                                </View>
                            </View>
                        </View>
                    </View>

                    <View style={styles.infoCard}>
                        <View style={styles.infoCardShadow} />
                        <View style={styles.infoCardFace}>
                            <View style={styles.infoRow}>
                                <Feather name="mail" size={20} color="#313030ff" />
                                <View style={styles.infoTextContainer}>
                                    <Text style={styles.infoLabel}>Email</Text>
                                    <Text style={styles.infoValue}>{email}</Text>
                                </View>
                            </View>
                        </View>
                    </View>

                    <View style={styles.infoCard}>
                        <View style={styles.infoCardShadow} />
                        <View style={styles.infoCardFace}>
                            <View style={styles.infoRow}>
                                <Feather name="calendar" size={20} color="#313030ff" />
                                <View style={styles.infoTextContainer}>
                                    <Text style={styles.infoLabel}>Member Since</Text>
                                    <Text style={styles.infoValue}>{creationDate}</Text>
                                </View>
                            </View>
                        </View>
                    </View>
                </View>

                {/* Quick Actions Section */}
                <View style={styles.sectionContainer}>
                    <Text style={styles.sectionTitle}>Quick Actions</Text>
                    
                    <TouchableOpacity style={styles.actionCard}>
                        <View style={styles.actionCardShadow} />
                        <View style={styles.actionCardFace}>
                            <Feather name="edit-2" size={22} color="#313030ff" />
                            <Text style={styles.actionText}>Edit Profile</Text>
                            <MaterialIcons name="chevron-right" size={24} color="#313030ff" />
                        </View>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.actionCard}>
                        <View style={styles.actionCardShadow} />
                        <View style={styles.actionCardFace}>
                            <Feather name="bell" size={22} color="#313030ff" />
                            <Text style={styles.actionText}>Notifications</Text>
                            <MaterialIcons name="chevron-right" size={24} color="#313030ff" />
                        </View>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.actionCard}>
                        <View style={styles.actionCardShadow} />
                        <View style={styles.actionCardFace}>
                            <Feather name="award" size={22} color="#313030ff" />
                            <Text style={styles.actionText}>Achievements</Text>
                            <MaterialIcons name="chevron-right" size={24} color="#313030ff" />
                        </View>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.actionCard}>
                        <View style={styles.actionCardShadow} />
                        <View style={styles.actionCardFace}>
                            <Feather name="help-circle" size={22} color="#313030ff" />
                            <Text style={styles.actionText}>Help & Support</Text>
                            <MaterialIcons name="chevron-right" size={24} color="#313030ff" />
                        </View>
                    </TouchableOpacity>
                </View>

                {/* Padding at bottom */}
                <View style={{ height: 20 }} />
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
        paddingTop: 20,
        paddingBottom: 30,
        alignItems: 'center',
        borderBottomLeftRadius: 30,
        borderBottomRightRadius: 30,
    },
    profileImageContainer: {
        marginBottom: 15,
    },
    profileImageShadow: {
        width: 110,
        height: 110,
        borderRadius: 55,
        backgroundColor: '#21c5e2ff',
        position: 'absolute',
        transform: [{ translateY: 4 }, { translateX: 3 }],
    },
    profileImageWrapper: {
        width: 110,
        height: 110,
        borderRadius: 55,
        backgroundColor: '#76dceeff',
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 3,
        borderColor: '#fff',
    },
    userName: {
        fontSize: 26,
        fontWeight: 'bold',
        color: '#313030ff',
        marginTop: 10,
    },
    userEmail: {
        fontSize: 14,
        color: '#313030ff',
        marginTop: 4,
        opacity: 0.8,
    },
    statsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        paddingHorizontal: 15,
        paddingVertical: 25,
    },
    statCard: {
        width: '30%',
        height: 120,
        position: 'relative',
    },
    statCardShadow: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        borderRadius: 15,
        backgroundColor: '#21c5e2ff',
        transform: [{ translateY: 4 }, { translateX: 3 }],
    },
    statCardFace: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        borderRadius: 15,
        backgroundColor: '#76dceeff',
        borderWidth: 0.5,
        borderColor: '#ccc',
        justifyContent: 'center',
        alignItems: 'center',
        padding: 10,
    },
    statNumber: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#313030ff',
        marginTop: 8,
    },
    statLabel: {
        fontSize: 12,
        color: '#313030ff',
        marginTop: 4,
        textAlign: 'center',
    },
    sectionContainer: {
        paddingHorizontal: 20,
        paddingVertical: 10,
    },
    sectionTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#313030ff',
        marginBottom: 15,
    },
    infoCard: {
        width: '100%',
        height: 70,
        marginBottom: 15,
        position: 'relative',
    },
    infoCardShadow: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        borderRadius: 12,
        backgroundColor: '#21c5e2ff',
        transform: [{ translateY: 3 }, { translateX: 2 }],
    },
    infoCardFace: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        borderRadius: 12,
        backgroundColor: '#76dceeff',
        borderWidth: 0.5,
        borderColor: '#ccc',
        justifyContent: 'center',
        paddingHorizontal: 20,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    infoTextContainer: {
        marginLeft: 15,
        flex: 1,
    },
    infoLabel: {
        fontSize: 12,
        color: '#313030ff',
        opacity: 0.7,
    },
    infoValue: {
        fontSize: 16,
        color: '#313030ff',
        fontWeight: '500',
        marginTop: 2,
    },
    actionCard: {
        width: '100%',
        height: 60,
        marginBottom: 12,
        position: 'relative',
    },
    actionCardShadow: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        borderRadius: 12,
        backgroundColor: '#21c5e2ff',
        transform: [{ translateY: 3 }, { translateX: 2 }],
    },
    actionCardFace: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        borderRadius: 12,
        backgroundColor: '#76dceeff',
        borderWidth: 0.5,
        borderColor: '#ccc',
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
    },
    actionText: {
        fontSize: 16,
        color: '#313030ff',
        fontWeight: '500',
        marginLeft: 15,
        flex: 1,
    },
})