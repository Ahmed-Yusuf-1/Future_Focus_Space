/**
 * Calendar Screen Component
 * 
 * This screen displays a study calendar with the following features:
 * - Interactive monthly calendar view with navigation
 * - Date selection to view study sessions for that day
 * - Visual indicators for days with scheduled activities
 * - List of study sessions for the selected date
 * - Monthly statistics summary (study days, total time, daily average)
 * 
 * The calendar helps users track their study habits and maintain
 * consistent learning schedules.
 */

import React, { useState } from 'react';
// React Native core UI components
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, StatusBar } from 'react-native';
// Smooth gradient backgrounds
import { LinearGradient } from 'expo-linear-gradient';
// Handle safe areas for notches and system UI
import { useSafeAreaInsets } from 'react-native-safe-area-context';
// Reusable card component and theme colors (OrganicCard not used but imported for consistency)
import { OrganicCard, organicTheme } from '../../components/OrganicCard';
// Icon libraries for calendar navigation and session types
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import AntDesign from '@expo/vector-icons/AntDesign';
import Ionicons from '@expo/vector-icons/Ionicons';
// Custom Google Fonts for elegant typography
import { useFonts, PlayfairDisplay_400Regular, PlayfairDisplay_400Regular_Italic } from '@expo-google-fonts/playfair-display';
import { Lato_400Regular } from '@expo-google-fonts/lato';
import { useTheme } from '../../components/ThemeContext';

/**
 * Main Calendar component that renders the study calendar page.
 * Manages calendar navigation and date selection state.
 */
export default function Calendar() {
    // Get safe area insets for proper padding on devices with notches
    const insets = useSafeAreaInsets();
    const { isDark, colors } = useTheme();
    
    // ============================================
    // STATE MANAGEMENT
    // ============================================
    
    // Currently selected date (for viewing study sessions)
    const [selectedDate, setSelectedDate] = useState(new Date());
    
    // Current month being displayed in the calendar view
    // (separate from selectedDate to allow browsing without changing selection)
    const [currentMonth, setCurrentMonth] = useState(new Date());

    // Load custom Google Fonts asynchronously
    const [fontsLoaded] = useFonts({
        PlayfairDisplay_400Regular,       // Serif font for headings
        PlayfairDisplay_400Regular_Italic, // Italic variant
        Lato_400Regular,                   // Sans-serif for body
    });

    // ============================================
    // CALENDAR CALCULATION FUNCTIONS
    // ============================================
    
    /**
     * Calculate calendar grid data for a given month
     * @param date - Date object representing the month to calculate
     * @returns Object containing:
     *   - daysInMonth: Total number of days in the month
     *   - startingDayOfWeek: Day of week the month starts on (0=Sun, 6=Sat)
     */
    const getDaysInMonth = (date: Date) => {
        const year = date.getFullYear();
        const month = date.getMonth();
        // First day of the month to determine starting weekday
        const firstDay = new Date(year, month, 1);
        // Last day of month (day 0 of next month = last day of current month)
        const lastDay = new Date(year, month + 1, 0);
        const daysInMonth = lastDay.getDate();
        const startingDayOfWeek = firstDay.getDay();
        
        return { daysInMonth, startingDayOfWeek };
    };

    // Destructure calendar data for current month view
    const { daysInMonth, startingDayOfWeek } = getDaysInMonth(currentMonth);
    
    // Arrays for displaying month and day names
    const monthNames = ['January', 'February', 'March', 'April', 'May', 'June',
                        'July', 'August', 'September', 'October', 'November', 'December'];
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    /**
     * Navigate to the previous month in the calendar view
     */
    const previousMonth = () => {
        setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1));
    };

    /**
     * Navigate to the next month in the calendar view
     */
    const nextMonth = () => {
        setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1));
    };

    /**
     * Check if a given day number is today's date
     * Used to highlight the current day in the calendar
     * @param day - Day number to check (1-31)
     * @returns true if the day matches today's date in current month view
     */
    const isToday = (day: number) => {
        const today = new Date();
        return day === today.getDate() && 
               currentMonth.getMonth() === today.getMonth() && 
               currentMonth.getFullYear() === today.getFullYear();
    };

    /**
     * Check if a given day number is the currently selected date
     * Used to highlight the user's selection in the calendar
     * @param day - Day number to check (1-31)
     * @returns true if the day matches the selected date
     */
    const isSelected = (day: number) => {
        return day === selectedDate.getDate() && 
               currentMonth.getMonth() === selectedDate.getMonth() && 
               currentMonth.getFullYear() === selectedDate.getFullYear();
    };

    /**
     * Render all calendar day cells for the current month
     * Creates a grid with:
     * - Empty cells for days before the month starts (alignment)
     * - Numbered day cells with tap handlers
     * - Visual indicators for today, selected day, and activity
     * @returns Array of View/TouchableOpacity elements for the calendar grid
     */
    const renderCalendarDays = () => {
        const days = [];
        
        // Add empty placeholder cells for proper grid alignment
        // (e.g., if month starts on Wednesday, add 3 empty cells for Sun-Tue)
        for (let i = 0; i < startingDayOfWeek; i++) {
            days.push(<View key={`empty-${i}`} style={styles.dayCell} />);
        }
        
        // Create touchable cells for each day of the month
        for (let day = 1; day <= daysInMonth; day++) {
            const today = isToday(day);
            const selected = isSelected(day);
            
            days.push(
                <TouchableOpacity
                    key={day}
                    style={styles.dayCell}
                    // Update selected date when user taps a day
                    onPress={() => setSelectedDate(new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day))}
                >
                    {/* Day number with conditional styling for today/selected */}
                    <View style={[
                        styles.dayNumber,
                        today && [styles.todayHighlight, { backgroundColor: colors.green, borderColor: colors.charcoal }],
                        selected && [styles.selectedDay, { backgroundColor: colors.charcoal }]
                    ]}>
                        <Text style={[
                            styles.dayText,
                            { color: colors.text },
                            (today || selected) && [styles.highlightedText, { color: isDark ? '#1A1D21' : organicTheme.bone }]
                        ]}>
                            {day}
                        </Text>
                    </View>
                    {/* Activity indicator dots - shows days with study sessions */}
                    {/* TODO: Replace hardcoded dates with actual session data */}
                    {(day === 5 || day === 12 || day === 18 || day === 25) && (
                        <View style={[styles.activityDot, { backgroundColor: colors.charcoal }]} />
                    )}
                </TouchableOpacity>
            );
        }
        
        return days;
    };

    // ============================================
    // SAMPLE DATA (TODO: Replace with actual data from Firebase)
    // ============================================
    
    /**
     * Sample study sessions for demonstration
     * In production, this should be fetched from Firebase based on selectedDate
     * Each session contains:
     * - id: Unique identifier
     * - title: Session name/subject
     * - time: Start time of the session
     * - duration: How long the session lasted
     * - type: 'pomodoro' or 'recall' (determines icon displayed)
     */
    const studySessions = [
        { id: 1, title: 'Mathematics Study', time: '09:00 AM', duration: '2h 30m', type: 'pomodoro' },
        { id: 2, title: 'Active Recall - Biology', time: '02:00 PM', duration: '1h 15m', type: 'recall' },
        { id: 3, title: 'Programming Practice', time: '05:30 PM', duration: '3h 00m', type: 'pomodoro' },
    ];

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
                        <Text style={[styles.tagText, { color: colors.text }]}>Your Schedule</Text>
                    </View>
                    <Text style={[styles.heroTitle, { color: colors.text }]}>
                        Study
                        <Text style={styles.heroTitleItalic}> Calendar</Text>
                    </Text>
                    <Text style={[styles.heroSubtitle, { color: colors.text }]}>
                        Track your study sessions and maintain consistent learning habits.
                    </Text>
                </View>

                {/* Calendar Card */}
                <View style={styles.calendarContainer}>
                    <View style={[styles.calendarCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                        {/* Month Navigation */}
                        <View style={styles.monthHeader}>
                            <TouchableOpacity onPress={previousMonth} style={[styles.navButton, { backgroundColor: colors.iconBadge }]}>
                                <AntDesign name="left" size={20} color={colors.text} />
                            </TouchableOpacity>
                            <Text style={[styles.monthText, { color: colors.text }]}>
                                {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
                            </Text>
                            <TouchableOpacity onPress={nextMonth} style={[styles.navButton, { backgroundColor: colors.iconBadge }]}>
                                <AntDesign name="right" size={20} color={colors.text} />
                            </TouchableOpacity>
                        </View>

                        {/* Day Names */}
                        <View style={styles.dayNamesRow}>
                            {dayNames.map((name) => (
                                <View key={name} style={styles.dayNameCell}>
                                    <Text style={[styles.dayNameText, { color: colors.text }]}>{name}</Text>
                                </View>
                            ))}
                        </View>

                        {/* Calendar Grid */}
                        <View style={styles.calendarGrid}>
                            {renderCalendarDays()}
                        </View>
                    </View>
                </View>

                {/* Legend */}
                <View style={styles.legendContainer}>
                    <View style={styles.legendItem}>
                        <View style={[styles.legendDot, { backgroundColor: colors.charcoal }]} />
                        <Text style={[styles.legendText, { color: colors.text }]}>Study Session</Text>
                    </View>
                    <View style={styles.legendItem}>
                        <View style={[styles.legendDot, { backgroundColor: colors.green, borderWidth: 2, borderColor: colors.charcoal }]} />
                        <Text style={[styles.legendText, { color: colors.text }]}>Today</Text>
                    </View>
                </View>

                {/* Study Sessions for Selected Date */}
                <View style={styles.sectionContainer}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>
                        {selectedDate.toLocaleDateString('en-US', { 
                            month: 'long', 
                            day: 'numeric', 
                            year: 'numeric' 
                        })}
                    </Text>

                    {studySessions.map((session, index) => (
                        <View key={session.id} style={[styles.sessionCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                            <View style={[styles.sessionIconContainer, { backgroundColor: colors.iconBadge }]}>
                                {session.type === 'pomodoro' ? (
                                    <AntDesign name="hourglass" size={22} color={colors.text} />
                                ) : (
                                    <MaterialIcons name="psychology" size={22} color={colors.text} />
                                )}
                            </View>
                            <View style={styles.sessionDetails}>
                                <Text style={[styles.sessionTitle, { color: colors.text }]}>{session.title}</Text>
                                <View style={styles.sessionMeta}>
                                    <AntDesign name="clock-circle" size={12} color={colors.text} style={{ opacity: 0.6 }} />
                                    <Text style={[styles.sessionTime, { color: colors.text }]}>{session.time}</Text>
                                    <Text style={[styles.sessionDuration, { color: colors.text }]}>• {session.duration}</Text>
                                </View>
                            </View>
                            <MaterialIcons name="chevron-right" size={24} color={colors.text} style={{ opacity: 0.4 }} />
                        </View>
                    ))}

                    {studySessions.length === 0 && (
                        <View style={[styles.emptyStateCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                            <MaterialIcons name="event-available" size={48} color={colors.text} style={{ opacity: 0.3 }} />
                            <Text style={[styles.emptyStateText, { color: colors.text }]}>No study sessions scheduled</Text>
                            <Text style={[styles.emptyStateSubtext, { color: colors.text }]}>Start a study session to track your progress</Text>
                        </View>
                    )}
                </View>

                {/* Stats Summary */}
                <View style={styles.statsContainer}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>This Month</Text>
                    <View style={styles.statsRow}>
                        <View style={[styles.miniStatCard, { backgroundColor: colors.green }]}>
                            <View style={[styles.iconBadge, { backgroundColor: colors.iconBadge }]}>
                                <MaterialIcons name="event-available" size={20} color={colors.text} />
                            </View>
                            <Text style={[styles.miniStatNumber, { color: colors.text }]}>12</Text>
                            <Text style={[styles.miniStatLabel, { color: colors.text }]}>Study Days</Text>
                        </View>

                        <View style={[styles.miniStatCard, { backgroundColor: colors.beige }]}>
                            <View style={[styles.iconBadge, { backgroundColor: colors.iconBadge }]}>
                                <AntDesign name="clock-circle" size={20} color={colors.text} />
                            </View>
                            <Text style={[styles.miniStatNumber, { color: colors.text }]}>48h</Text>
                            <Text style={[styles.miniStatLabel, { color: colors.text }]}>Total Time</Text>
                        </View>

                        <View style={[styles.miniStatCard, { backgroundColor: colors.blue }]}>
                            <View style={[styles.iconBadge, { backgroundColor: colors.iconBadge }]}>
                                <Ionicons name="trending-up" size={20} color={colors.text} />
                            </View>
                            <Text style={[styles.miniStatNumber, { color: colors.text }]}>4h</Text>
                            <Text style={[styles.miniStatLabel, { color: colors.text }]}>Daily Avg</Text>
                        </View>
                    </View>
                </View>
            </ScrollView>
        </LinearGradient>
    );
}

/**
 * StyleSheet for the Calendar screen
 * 
 * Organized into sections:
 * - Container & Layout: Base container styles
 * - Header: Hero section with title
 * - Calendar: Monthly calendar grid and navigation
 * - Legend: Color/symbol explanations
 * - Sessions: Study session cards
 * - Stats: Monthly statistics summary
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
        fontSize: 40,
        fontFamily: 'PlayfairDisplay_400Regular',
        color: organicTheme.dark,
        lineHeight: 50,
    },
    heroTitleItalic: {
        fontFamily: 'PlayfairDisplay_400Regular_Italic',
        fontSize: 40,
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
    // CALENDAR CARD STYLES (Glass-morphism effect)
    // ============================================
    
    // Outer container for the calendar card
    calendarContainer: {
        paddingHorizontal: 24,
        marginTop: 10,
    },
    calendarCard: {
        backgroundColor: 'rgba(255, 255, 255, 0.55)',
        borderWidth: 1,
        borderColor: 'rgba(44, 62, 80, 0.08)',
        borderRadius: 24,
        padding: 18,
    },
    monthHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 20,
    },
    navButton: {
        padding: 10,
        backgroundColor: 'rgba(255, 255, 255, 0.6)',
        borderRadius: 12,
    },
    monthText: {
        fontSize: 18,
        fontFamily: 'PlayfairDisplay_400Regular_Italic',
        color: organicTheme.dark,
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
        fontFamily: 'Lato_400Regular',
        fontWeight: '600',
        color: organicTheme.dark,
        opacity: 0.6,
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
        fontFamily: 'Lato_400Regular',
        color: organicTheme.dark,
    },
    todayHighlight: {
        backgroundColor: organicTheme.green,
        borderWidth: 2,
        borderColor: organicTheme.charcoal,
    },
    selectedDay: {
        backgroundColor: organicTheme.charcoal,
    },
    highlightedText: {
        color: organicTheme.bone,
        fontWeight: 'bold',
    },
    // Small dot indicator showing days with study sessions
    activityDot: {
        position: 'absolute',
        bottom: 5,
        width: 5,
        height: 5,
        borderRadius: 2.5,
        backgroundColor: organicTheme.charcoal,
    },
    
    // ============================================
    // LEGEND STYLES
    // ============================================
    
    // Container for calendar legend items
    legendContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 24,
        paddingVertical: 18,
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
    // Legend item description text
    legendText: {
        fontSize: 12,
        fontFamily: 'Lato_400Regular',
        color: organicTheme.dark,
        opacity: 0.7,
    },
    
    // ============================================
    // SECTION & SESSION CARD STYLES
    // ============================================
    
    // Generic section container with padding
    sectionContainer: {
        paddingHorizontal: 24,
        paddingTop: 10,
    },
    // Section header text (date or "This Month")
    sectionTitle: {
        fontSize: 18,
        fontFamily: 'PlayfairDisplay_400Regular_Italic',
        color: organicTheme.dark,
        marginBottom: 15,
    },
    
    // Study session card with glass-morphism styling
    sessionCard: {
        backgroundColor: 'rgba(255, 255, 255, 0.55)',
        borderWidth: 1,
        borderColor: 'rgba(44, 62, 80, 0.08)',
        borderRadius: 18,
        padding: 16,
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 12,
    },
    sessionIconContainer: {
        width: 46,
        height: 46,
        borderRadius: 14,
        backgroundColor: 'rgba(255, 255, 255, 0.6)',
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: 14,
    },
    sessionDetails: {
        flex: 1,
    },
    sessionTitle: {
        fontSize: 16,
        fontFamily: 'Lato_400Regular',
        fontWeight: '600',
        color: organicTheme.dark,
    },
    sessionMeta: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 5,
        gap: 5,
    },
    sessionTime: {
        fontSize: 13,
        fontFamily: 'Lato_400Regular',
        color: organicTheme.dark,
        opacity: 0.6,
    },
    sessionDuration: {
        fontSize: 13,
        fontFamily: 'Lato_400Regular',
        color: organicTheme.dark,
        opacity: 0.6,
    },
    emptyStateCard: {
        backgroundColor: 'rgba(255, 255, 255, 0.55)',
        borderWidth: 1,
        borderColor: 'rgba(44, 62, 80, 0.08)',
        borderRadius: 18,
        padding: 30,
        alignItems: 'center',
        justifyContent: 'center',
    },
    emptyStateText: {
        fontSize: 16,
        fontFamily: 'Lato_400Regular',
        fontWeight: '600',
        color: organicTheme.dark,
        marginTop: 15,
    },
    // Secondary text for empty state
    emptyStateSubtext: {
        fontSize: 13,
        fontFamily: 'Lato_400Regular',
        color: organicTheme.dark,
        opacity: 0.6,
        marginTop: 5,
        textAlign: 'center',
    },
    
    // ============================================
    // MONTHLY STATISTICS STYLES
    // ============================================
    
    // Container for monthly stats section
    statsContainer: {
        paddingHorizontal: 24,
        paddingTop: 20,
    },
    statsRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 12,
    },
    miniStatCard: {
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
    miniStatNumber: {
        fontSize: 20,
        fontFamily: 'PlayfairDisplay_400Regular',
        fontWeight: 'bold',
        color: organicTheme.dark,
        marginTop: 8,
    },
    miniStatLabel: {
        fontSize: 11,
        fontFamily: 'Lato_400Regular',
        color: organicTheme.dark,
        marginTop: 4,
        textAlign: 'center',
        opacity: 0.7,
    },
});