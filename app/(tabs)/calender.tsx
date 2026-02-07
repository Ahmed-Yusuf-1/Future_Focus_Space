import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import AntDesign from '@expo/vector-icons/AntDesign';
import Ionicons from '@expo/vector-icons/Ionicons';

export default function Calendar() {
    const [selectedDate, setSelectedDate] = useState(new Date());
    const [currentMonth, setCurrentMonth] = useState(new Date());

    // Get calendar data
    const getDaysInMonth = (date: Date) => {
        const year = date.getFullYear();
        const month = date.getMonth();
        const firstDay = new Date(year, month, 1);
        const lastDay = new Date(year, month + 1, 0);
        const daysInMonth = lastDay.getDate();
        const startingDayOfWeek = firstDay.getDay();
        
        return { daysInMonth, startingDayOfWeek };
    };

    const { daysInMonth, startingDayOfWeek } = getDaysInMonth(currentMonth);
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                        'July', 'August', 'September', 'October', 'November', 'December'];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    const previousMonth = () => {
        setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));
    };

    const nextMonth = () => {
        setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));
    };

    const isToday = (day: number) => {
        const today = new Date();
        return day === today.getDate() && 
               currentMonth.getMonth() === today.getMonth() && 
               currentMonth.getFullYear() === today.getFullYear();
    };

    const isSelected = (day: number) => {
        return day === selectedDate.getDate() && 
               currentMonth.getMonth() === selectedDate.getMonth() && 
               currentMonth.getFullYear() === selectedDate.getFullYear();
    };

    const renderCalendarDays = () => {
        const days = [];
        
        // Add empty cells for days before month starts
        for (let i = 0; i < startingDayOfWeek; i++) {
            days.push(<View key={`empty-${i}`} style={styles.dayCell} />);
        }
        
        // Add days of the month
        for (let day = 1; day <= daysInMonth; day++) {
            const today = isToday(day);
            const selected = isSelected(day);
            
            days.push(
                <TouchableOpacity
                    key={day}
                    style={styles.dayCell}
                    onPress={() => setSelectedDate(new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day))}
                >
                    <View style={[
                        styles.dayNumber,
                        today && styles.todayHighlight,
                        selected && styles.selectedDay
                    ]}>
                        <Text style={[
                            styles.dayText,
                            (today || selected) && styles.highlightedText
                        ]}>
                            {day}
                        </Text>
                    </View>
                    {/* Activity indicator dots */}
                    {(day === 5 || day === 12 || day === 18 || day === 25) && (
                        <View style={styles.activityDot} />
                    )}
                </TouchableOpacity>
            );
        }
        
        return days;
    };

    // Sample study sessions for the selected date
    const studySessions = [
        { id: 1, title: 'Mathematics Study', time: '09:00 AM', duration: '2h 30m', type: 'pomodoro' },
        { id: 2, title: 'Active Recall - Biology', time: '02:00 PM', duration: '1h 15m', type: 'recall' },
        { id: 3, title: 'Programming Practice', time: '05:30 PM', duration: '3h 00m', type: 'pomodoro' },
    ];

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
                    <Ionicons name="calendar" size={50} color="#313030ff" />
                    <Text style={styles.headerTitle}>Study Calendar</Text>
                    <Text style={styles.headerSubtitle}>Track your study sessions</Text>
                </LinearGradient>

                {/* Calendar Card */}
                <View style={styles.calendarContainer}>
                    <View style={styles.calendarCard}>
                        <View style={styles.calendarCardShadow} />
                        <View style={styles.calendarCardFace}>
                            {/* Month Navigation */}
                            <View style={styles.monthHeader}>
                                <TouchableOpacity onPress={previousMonth} style={styles.navButton}>
                                    <AntDesign name="left" size={24} color="#313030ff" />
                                </TouchableOpacity>
                                <Text style={styles.monthText}>
                                    {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
                                </Text>
                                <TouchableOpacity onPress={nextMonth} style={styles.navButton}>
                                    <AntDesign name="right" size={24} color="#313030ff" />
                                </TouchableOpacity>
                            </View>

                            {/* Day Names */}
                            <View style={styles.dayNamesRow}>
                                {dayNames.map((name) => (
                                    <View key={name} style={styles.dayNameCell}>
                                        <Text style={styles.dayNameText}>{name}</Text>
                                    </View>
                                ))}
                            </View>

                            {/* Calendar Grid */}
                            <View style={styles.calendarGrid}>
                                {renderCalendarDays()}
                            </View>
                        </View>
                    </View>
                </View>

                {/* Legend */}
                <View style={styles.legendContainer}>
                    <View style={styles.legendItem}>
                        <View style={[styles.legendDot, { backgroundColor: '#21c5e2ff' }]} />
                        <Text style={styles.legendText}>Study Session</Text>
                    </View>
                    <View style={styles.legendItem}>
                        <View style={[styles.legendDot, { backgroundColor: '#76dceeff', borderWidth: 2, borderColor: '#21c5e2ff' }]} />
                        <Text style={styles.legendText}>Today</Text>
                    </View>
                </View>

                {/* Study Sessions for Selected Date */}
                <View style={styles.sectionContainer}>
                    <Text style={styles.sectionTitle}>
                        {selectedDate.toLocaleDateString('en-US', { 
                            month: 'long', 
                            day: 'numeric', 
                            year: 'numeric' 
                        })}
                    </Text>

                    {studySessions.map((session) => (
                        <View key={session.id} style={styles.sessionCard}>
                            <View style={styles.sessionCardShadow} />
                            <View style={styles.sessionCardFace}>
                                <View style={styles.sessionIconContainer}>
                                    {session.type === 'pomodoro' ? (
                                        <Ionicons name="timer" size={28} color="#21c5e2ff" />
                                    ) : (
                                        <MaterialIcons name="psychology" size={28} color="#21c5e2ff" />
                                    )}
                                </View>
                                <View style={styles.sessionDetails}>
                                    <Text style={styles.sessionTitle}>{session.title}</Text>
                                    <View style={styles.sessionMeta}>
                                        <AntDesign name="clock-circle" size={14} color="#313030ff" />
                                        <Text style={styles.sessionTime}>{session.time}</Text>
                                        <Text style={styles.sessionDuration}>• {session.duration}</Text>
                                    </View>
                                </View>
                                <MaterialIcons name="chevron-right" size={24} color="#313030ff" />
                            </View>
                        </View>
                    ))}

                    {studySessions.length === 0 && (
                        <View style={styles.emptyStateCard}>
                            <View style={styles.emptyStateCardShadow} />
                            <View style={styles.emptyStateCardFace}>
                                <MaterialIcons name="event-available" size={48} color="#ccc" />
                                <Text style={styles.emptyStateText}>No study sessions scheduled</Text>
                                <Text style={styles.emptyStateSubtext}>Start a study session to track your progress</Text>
                            </View>
                        </View>
                    )}
                </View>

                {/* Stats Summary */}
                <View style={styles.statsContainer}>
                    <Text style={styles.sectionTitle}>This Month</Text>
                    <View style={styles.statsRow}>
                        <View style={styles.miniStatCard}>
                            <View style={styles.miniStatCardShadow} />
                            <View style={styles.miniStatCardFace}>
                                <MaterialIcons name="event-available" size={24} color="#21c5e2ff" />
                                <Text style={styles.miniStatNumber}>12</Text>
                                <Text style={styles.miniStatLabel}>Study Days</Text>
                            </View>
                        </View>

                        <View style={styles.miniStatCard}>
                            <View style={styles.miniStatCardShadow} />
                            <View style={styles.miniStatCardFace}>
                                <AntDesign name="clock-circle" size={24} color="#21c5e2ff" />
                                <Text style={styles.miniStatNumber}>48h</Text>
                                <Text style={styles.miniStatLabel}>Total Time</Text>
                            </View>
                        </View>

                        <View style={styles.miniStatCard}>
                            <View style={styles.miniStatCardShadow} />
                            <View style={styles.miniStatCardFace}>
                                <Ionicons name="trending-up" size={24} color="#21c5e2ff" />
                                <Text style={styles.miniStatNumber}>4h</Text>
                                <Text style={styles.miniStatLabel}>Daily Avg</Text>
                            </View>
                        </View>
                    </View>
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
    calendarContainer: {
        paddingHorizontal: 15,
        paddingTop: 20,
    },
    calendarCard: {
        width: '100%',
        minHeight: 380,
        position: 'relative',
    },
    calendarCardShadow: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        borderRadius: 20,
        backgroundColor: '#21c5e2ff',
        transform: [{ translateY: 4 }, { translateX: 3 }],
    },
    calendarCardFace: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        borderRadius: 20,
        backgroundColor: '#76dceeff',
        borderWidth: 0.5,
        borderColor: '#ccc',
        padding: 15,
    },
    monthHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    navButton: {
        padding: 10,
    },
    monthText: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#313030ff',
    },
    dayNamesRow: {
        flexDirection: 'row',
        marginBottom: 10,
    },
    dayNameCell: {
        flex: 1,
        alignItems: 'center',
    },
    dayNameText: {
        fontSize: 12,
        fontWeight: '600',
        color: '#313030ff',
    },
    calendarGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
    },
    dayCell: {
        width: '14.28%',
        aspectRatio: 1,
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
    },
    dayNumber: {
        width: 36,
        height: 36,
        borderRadius: 18,
        alignItems: 'center',
        justifyContent: 'center',
    },
    dayText: {
        fontSize: 14,
        color: '#313030ff',
    },
    todayHighlight: {
        backgroundColor: 'rgba(255, 255, 255, 0.5)',
        borderWidth: 2,
        borderColor: '#21c5e2ff',
    },
    selectedDay: {
        backgroundColor: '#21c5e2ff',
    },
    highlightedText: {
        color: '#fff',
        fontWeight: 'bold',
    },
    activityDot: {
        position: 'absolute',
        bottom: 5,
        width: 5,
        height: 5,
        borderRadius: 2.5,
        backgroundColor: '#21c5e2ff',
    },
    legendContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 20,
        paddingVertical: 15,
    },
    legendItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    legendDot: {
        width: 12,
        height: 12,
        borderRadius: 6,
    },
    legendText: {
        fontSize: 12,
        color: '#313030ff',
    },
    sectionContainer: {
        paddingHorizontal: 20,
        paddingTop: 10,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#313030ff',
        marginBottom: 15,
    },
    sessionCard: {
        width: '100%',
        height: 80,
        marginBottom: 12,
        position: 'relative',
    },
    sessionCardShadow: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        borderRadius: 15,
        backgroundColor: '#21c5e2ff',
        transform: [{ translateY: 3 }, { translateX: 2 }],
    },
    sessionCardFace: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        borderRadius: 15,
        backgroundColor: '#76dceeff',
        borderWidth: 0.5,
        borderColor: '#ccc',
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 15,
    },
    sessionIconContainer: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: 'rgba(255, 255, 255, 0.5)',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 15,
    },
    sessionDetails: {
        flex: 1,
    },
    sessionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: '#313030ff',
    },
    sessionMeta: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 5,
        gap: 5,
    },
    sessionTime: {
        fontSize: 13,
        color: '#313030ff',
        opacity: 0.8,
    },
    sessionDuration: {
        fontSize: 13,
        color: '#313030ff',
        opacity: 0.8,
    },
    emptyStateCard: {
        width: '100%',
        height: 180,
        position: 'relative',
    },
    emptyStateCardShadow: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        borderRadius: 15,
        backgroundColor: '#21c5e2ff',
        transform: [{ translateY: 3 }, { translateX: 2 }],
    },
    emptyStateCardFace: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        borderRadius: 15,
        backgroundColor: '#76dceeff',
        borderWidth: 0.5,
        borderColor: '#ccc',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
    },
    emptyStateText: {
        fontSize: 16,
        fontWeight: '600',
        color: '#313030ff',
        marginTop: 15,
    },
    emptyStateSubtext: {
        fontSize: 13,
        color: '#313030ff',
        opacity: 0.7,
        marginTop: 5,
        textAlign: 'center',
    },
    statsContainer: {
        paddingHorizontal: 20,
        paddingTop: 20,
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    miniStatCard: {
        width: '31%',
        height: 110,
        position: 'relative',
    },
    miniStatCardShadow: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        borderRadius: 12,
        backgroundColor: '#21c5e2ff',
        transform: [{ translateY: 3 }, { translateX: 2 }],
    },
    miniStatCardFace: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        borderRadius: 12,
        backgroundColor: '#76dceeff',
        borderWidth: 0.5,
        borderColor: '#ccc',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 10,
    },
    miniStatNumber: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#313030ff',
        marginTop: 8,
    },
    miniStatLabel: {
        fontSize: 11,
        color: '#313030ff',
        marginTop: 4,
        textAlign: 'center',
    },
});