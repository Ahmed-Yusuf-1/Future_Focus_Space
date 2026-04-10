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

import React, { useEffect, useMemo, useRef, useState } from 'react';
// React Native core UI components
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, StatusBar, TextInput, Alert, Platform, Modal, Animated, PanResponder, LayoutChangeEvent } from 'react-native';
// Smooth gradient backgrounds
import { LinearGradient } from 'expo-linear-gradient';
// Handle safe areas for notches and system UI
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
// Theme constants for shared palette fallback values
import { organicTheme } from '../../components/OrganicCard';
// Icon libraries for calendar navigation and session types
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import AntDesign from '@expo/vector-icons/AntDesign';
import Ionicons from '@expo/vector-icons/Ionicons';
// Custom Google Fonts for elegant typography
import { useFonts, PlayfairDisplay_400Regular, PlayfairDisplay_400Regular_Italic } from '@expo-google-fonts/playfair-display';
import { Lato_400Regular } from '@expo-google-fonts/lato';
import { useTheme } from '../../components/ThemeContext';
import ReviewHorizonHistogram from '../../components/ReviewHorizonHistogram';
import { getTechniqueRoute } from '../../components/studyTechniqueRoutes';
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { auth } from '../../firebase/firebaseConfig';
import { getDailyUsageSecondsMap } from '../../components/dailyUsageHeatmap';

type StudyTechnique = 'Active Recall' | 'Pomodoro' | 'Spaced Repetition' | 'Deep Work' | 'Flashcards' | 'Custom';

interface StudyEvent {
    id: string;
    title: string;
    dateKey: string;
    time: string;
    durationMinutes: number;
    technique: string;
    techniqueSummary?: string;
    notes?: string;
    reminderNotificationId?: string;
}

const CALENDAR_EVENTS_STORAGE_KEY = 'calendar.events.v1';
const CALENDAR_NOTIFICATION_CHANNEL_ID = 'focus-alerts-calendar-events';

const isStoredStudyEvent = (value: unknown): value is StudyEvent => {
    if (!value || typeof value !== 'object') {
        return false;
    }

    const candidate = value as Partial<StudyEvent>;
    return (
        typeof candidate.id === 'string'
        && typeof candidate.title === 'string'
        && typeof candidate.dateKey === 'string'
        && typeof candidate.time === 'string'
        && typeof candidate.durationMinutes === 'number'
        && typeof candidate.technique === 'string'
    );
};

/**
 * Main Calendar component that renders the study calendar page.
 * Manages calendar navigation and date selection state.
 */
export default function Calendar() {
    // Get safe area insets for proper padding on devices with notches
    const insets = useSafeAreaInsets();
    const router = useRouter();
    const { isDark, colors } = useTheme();
    
    // ============================================
    // STATE MANAGEMENT
    // ============================================
    
    // Currently selected date (for viewing study sessions)
    const [selectedDate, setSelectedDate] = useState(new Date());
    
    // Current month being displayed in the calendar view
    // (separate from selectedDate to allow browsing without changing selection)
    const [currentMonth, setCurrentMonth] = useState(new Date());
    const [events, setEvents] = useState<StudyEvent[]>([]);
    const [isAddEventExpanded, setIsAddEventExpanded] = useState(false);
    const [upcomingClockMs, setUpcomingClockMs] = useState(() => Date.now());
    const [dailyUsageSeconds, setDailyUsageSeconds] = useState<Record<string, number>>({});
    const usageUserId = auth.currentUser?.uid ?? null;

    const [isDraggingAddEventButton, setIsDraggingAddEventButton] = useState(false);
    const addEventButtonPan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
    const handleAddEventRef = useRef<(targetDate?: Date) => void>(() => {});
    const calendarGridRef = useRef<View | null>(null);
    const calendarGridWindow = useRef<{ x: number; y: number; width: number; height: number } | null>(null);
    const dayCellLayouts = useRef<Record<number, { x: number; y: number; width: number; height: number }>>({});
    const hasHydratedEvents = useRef(false);
    const isTechniqueNavigationLockedRef = useRef(false);
    const techniqueNavigationLockTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Form state for creating a calendar event on the currently selected date.
    const [eventTitle, setEventTitle] = useState('');
    const [selectedTechnique, setSelectedTechnique] = useState<StudyTechnique>('Active Recall');
    const [customTechnique, setCustomTechnique] = useState('');
    const [eventTime, setEventTime] = useState('');
    const [durationMinutes, setDurationMinutes] = useState('45');
    const [eventNotes, setEventNotes] = useState('');
    const [showAndroidTimePicker, setShowAndroidTimePicker] = useState(false);
    const [showIosTimePickerModal, setShowIosTimePickerModal] = useState(false);
    const [pickerTime, setPickerTime] = useState(new Date());

    // Load custom Google Fonts asynchronously
    const [fontsLoaded] = useFonts({
        PlayfairDisplay_400Regular,       // Serif font for headings
        PlayfairDisplay_400Regular_Italic, // Italic variant
        Lato_400Regular,                   // Sans-serif for body
    });

    useEffect(() => {
        router.prefetch('/activeRecall');
        router.prefetch('/pomodoro');
        router.prefetch('/spacedRepetition');
        router.prefetch('/deepWork');
    }, [router]);

    useEffect(() => {
        return () => {
            if (techniqueNavigationLockTimeoutRef.current) {
                clearTimeout(techniqueNavigationLockTimeoutRef.current);
                techniqueNavigationLockTimeoutRef.current = null;
            }
        };
    }, []);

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
    const techniqueOptions: StudyTechnique[] = ['Active Recall', 'Pomodoro', 'Spaced Repetition', 'Deep Work', 'Flashcards', 'Custom'];
    const implementedTechniques = new Set<StudyTechnique>(['Active Recall', 'Pomodoro', 'Custom']);

    const usageIntensityPalette = useMemo(
        () => (
            isDark
                ? ['transparent', '#22352A', '#2D5C3D', '#3D8E5A', '#60D686']
                : ['transparent', '#E8F5E9', '#C8E6C9', '#8BCB93', '#2E7D32']
        ),
        [isDark]
    );

    const formatDateKey = (date: Date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    };

    const isPastDateKey = (dateKey: string) => {
        const [year, month, day] = dateKey.split('-').map(Number);
        if (!year || !month || !day) {
            return false;
        }

        const candidate = new Date(year, month - 1, day);
        return isPastCalendarDate(candidate);
    };

    const formatTimeForField = (date: Date) => {
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');
        return `${hours}:${minutes}`;
    };

    const parseTimeStringToDate = (time: string) => {
        const parsed = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time.trim());
        const nextDate = new Date();
        if (!parsed) {
            return nextDate;
        }
        nextDate.setHours(Number(parsed[1]), Number(parsed[2]), 0, 0);
        return nextDate;
    };

    const parseTimeToMinutes = (time: string) => {
        const [hours, minutes] = time.split(':').map(Number);
        return hours * 60 + minutes;
    };

    const toEventDateTime = (dateKey: string, time: string) => {
        const [year, month, day] = dateKey.split('-').map(Number);
        const [hours, minutes] = time.split(':').map(Number);
        return new Date(year, (month ?? 1) - 1, day ?? 1, hours ?? 0, minutes ?? 0, 0, 0);
    };

    const ensureNotificationPermissions = async () => {
        const existing = await Notifications.getPermissionsAsync();
        if (existing.status === 'granted') {
            return true;
        }

        const requested = await Notifications.requestPermissionsAsync();
        return requested.status === 'granted';
    };

    const scheduleEventReminder = async (event: StudyEvent) => {
        const targetDate = toEventDateTime(event.dateKey, event.time);
        if (targetDate.getTime() <= Date.now()) {
            return null;
        }

        const hasPermission = await ensureNotificationPermissions();
        if (!hasPermission) {
            return null;
        }

        const identifier = await Notifications.scheduleNotificationAsync({
            content: {
                title: 'Study session starts now',
                body: `${event.title} (${event.technique}) is ready.`,
                data: {
                    eventId: event.id,
                    dateKey: event.dateKey,
                    time: event.time,
                    technique: event.technique,
                    source: 'calendar-event',
                },
                sound: true,
            },
            trigger: {
                type: Notifications.SchedulableTriggerInputTypes.DATE,
                date: targetDate,
                channelId: CALENDAR_NOTIFICATION_CHANNEL_ID,
            },
        });

        return identifier;
    };

    const formatMinutesToTime = (totalMinutes: number) => {
        const normalized = ((totalMinutes % (24 * 60)) + (24 * 60)) % (24 * 60);
        const hours = Math.floor(normalized / 60);
        const minutes = normalized % 60;
        return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
    };

    const getUsageIntensityLevel = (dateKey: string) => {
        const usageSeconds = dailyUsageSeconds[dateKey] ?? 0;
        if (usageSeconds <= 0) {
            return 0;
        }

        if (usageSeconds < 5 * 60) {
            return 1;
        }

        if (usageSeconds < 15 * 60) {
            return 2;
        }

        if (usageSeconds < 45 * 60) {
            return 3;
        }

        return 4;
    };

    const getUsageIntensityColor = (dateKey: string) => usageIntensityPalette[getUsageIntensityLevel(dateKey)];

    const selectedDateKey = useMemo(() => formatDateKey(selectedDate), [selectedDate]);

    const selectedDateEvents = useMemo(() => {
    const now = upcomingClockMs; // Using the timer that updates every 15 seconds

    return events
        .filter((event) => {
            // 1. Check if the event matches the calendar day you tapped
            if (event.dateKey !== selectedDateKey) {
                return false;
            }

            // 2. Convert the event's start time into milliseconds
            const scheduledStart = toEventDateTime(event.dateKey, event.time).getTime();

            // 3. Only keep it if the current time has passed the start time
            return scheduledStart <= now;
        })
        .sort((a, b) => parseTimeToMinutes(a.time) - parseTimeToMinutes(b.time));
        
// Added upcomingClockMs so the list refreshes automatically as time passes
}, [events, selectedDateKey, upcomingClockMs]);

    const upcomingEvents = useMemo(() => {
        const now = upcomingClockMs;
        return events
            .filter((event) => {
                const scheduledStart = toEventDateTime(event.dateKey, event.time).getTime();
                return scheduledStart > now;
            })
            .sort((a, b) => {
                if (a.dateKey === b.dateKey) {
                    return parseTimeToMinutes(a.time) - parseTimeToMinutes(b.time);
                }
                return a.dateKey.localeCompare(b.dateKey);
            })
            .slice(0, 5);
    }, [events, upcomingClockMs]);

    const monthEvents = useMemo(() => {
        return events.filter((event) => {
            const [year, month] = event.dateKey.split('-').map(Number);
            return year === currentMonth.getFullYear() && month - 1 === currentMonth.getMonth();
        });
    }, [events, currentMonth]);

    const monthlyStudyDays = useMemo(() => new Set(monthEvents.map((event) => event.dateKey)).size, [monthEvents]);
    const monthlyTotalMinutes = useMemo(
        () => monthEvents.reduce((total, event) => total + event.durationMinutes, 0),
        [monthEvents]
    );
    const monthlyAverageMinutes = useMemo(
        () => (monthlyStudyDays === 0 ? 0 : Math.round(monthlyTotalMinutes / monthlyStudyDays)),
        [monthlyStudyDays, monthlyTotalMinutes]
    );

    const formatMinutes = (minutes: number) => {
        if (minutes <= 0) {
            return '0m';
        }
        const hours = Math.floor(minutes / 60);
        const remaining = minutes % 60;
        if (hours === 0) {
            return `${remaining}m`;
        }
        if (remaining === 0) {
            return `${hours}h`;
        }
        return `${hours}h ${remaining}m`;
    };

    const getTechniqueIcon = (technique: string) => {
        const normalized = technique.toLowerCase();
        if (normalized.includes('recall')) {
            return <MaterialIcons name="psychology" size={22} color={colors.text} />;
        }
        return <AntDesign name="hourglass" size={22} color={colors.text} />;
    };

    const hasEventsOnDay = (day: number) => {
        const dateKey = formatDateKey(new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day));
        return events.some((event) => event.dateKey === dateKey);
    };

    const measureCalendarGrid = () => {
        if (!calendarGridRef.current) {
            return;
        }

        calendarGridRef.current.measureInWindow((x, y, width, height) => {
            calendarGridWindow.current = { x, y, width, height };
        });
    };

    const onCalendarGridLayout = () => {
        requestAnimationFrame(measureCalendarGrid);
    };

    const onDayCellLayout = (day: number, event: LayoutChangeEvent) => {
        const { x, y, width, height } = event.nativeEvent.layout;
        dayCellLayouts.current[day] = { x, y, width, height };
    };

    const resetAddEventButtonPosition = () => {
        addEventButtonPan.stopAnimation();
        addEventButtonPan.setValue({ x: 0, y: 0 });
        setIsDraggingAddEventButton(false);
    };

    const isPastCalendarDate = (date: Date) => {
        const today = new Date();
        const candidate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
        const normalizedToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        return candidate < normalizedToday;
    };


    const getDropDayFromPoint = (pageX: number, pageY: number) => {
        const gridFrame = calendarGridWindow.current;
        if (!gridFrame) {
            return null;
        }

        const HIT_SLOP_PX = 10;
        let nearestDay: number | null = null;
        let nearestDistance = Number.POSITIVE_INFINITY;

        for (let day = 1; day <= daysInMonth; day++) {
            const layout = dayCellLayouts.current[day];
            if (!layout) {
                continue;
            }

            const absoluteX = gridFrame.x + layout.x;
            const absoluteY = gridFrame.y + layout.y;
            const insideX = pageX >= absoluteX - HIT_SLOP_PX && pageX <= absoluteX + layout.width + HIT_SLOP_PX;
            const insideY = pageY >= absoluteY - HIT_SLOP_PX && pageY <= absoluteY + layout.height + HIT_SLOP_PX;

            if (insideX && insideY) {
                return day;
            }

            const centerX = absoluteX + layout.width / 2;
            const centerY = absoluteY + layout.height / 2;
            const distance = Math.hypot(pageX - centerX, pageY - centerY);

            if (distance < nearestDistance) {
                nearestDistance = distance;
                nearestDay = day;
            }
        }

        // Near-miss fallback so drag release still lands on the closest day cell.
        if (nearestDay !== null && nearestDistance <= 42) {
            return nearestDay;
        }

        return null;
    };

    const addEventButtonPanResponder = useMemo(
        () => PanResponder.create({
            onStartShouldSetPanResponder: () => false,
            onMoveShouldSetPanResponder: (_, gestureState) => {
                return Math.abs(gestureState.dx) > 5 || Math.abs(gestureState.dy) > 5;
            },
            onPanResponderGrant: () => {
                // Re-measure right before drag to avoid stale coordinates after scrolling.
                measureCalendarGrid();
                setIsDraggingAddEventButton(true);
            },
            onPanResponderTerminationRequest: () => false,
            onPanResponderMove: Animated.event(
                [null, { dx: addEventButtonPan.x, dy: addEventButtonPan.y }],
                { useNativeDriver: false }
            ),
            onPanResponderRelease: (_, gestureState) => {
                const droppedDay = getDropDayFromPoint(gestureState.moveX, gestureState.moveY);

                if (droppedDay) {
                    const targetDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), droppedDay);
                    handleAddEventRef.current(targetDate);
                }

                Animated.spring(addEventButtonPan, {
                    toValue: { x: 0, y: 0 },
                    useNativeDriver: false,
                    friction: 8,
                    tension: 80,
                }).start(() => setIsDraggingAddEventButton(false));
            },
            onPanResponderTerminate: () => {
                Animated.spring(addEventButtonPan, {
                    toValue: { x: 0, y: 0 },
                    useNativeDriver: false,
                    friction: 8,
                    tension: 80,
                }).start(() => setIsDraggingAddEventButton(false));
            },
        }),
        [daysInMonth, currentMonth, addEventButtonPan]
    );

    useEffect(() => {
        dayCellLayouts.current = {};
        requestAnimationFrame(measureCalendarGrid);
    }, [currentMonth]);

    useEffect(() => {
        const intervalId = setInterval(() => {
            setUpcomingClockMs(Date.now());
        }, 15000);

        return () => clearInterval(intervalId);
    }, []);

    useEffect(() => {
        let isMounted = true;

        const loadDailyUsage = async () => {
            try {
                const storedUsage = await getDailyUsageSecondsMap(usageUserId);
                if (isMounted) {
                    setDailyUsageSeconds(storedUsage);
                }
            } catch (error) {
                console.warn('Failed to load daily usage heatmap data.', error);
            }
        };

        void loadDailyUsage();

        return () => {
            isMounted = false;
        };
    }, [usageUserId, upcomingClockMs]);

    useEffect(() => {
        // Keep the calendar grid clean while the app stays open across day boundaries.
        setEvents((previous) => {
            const cleaned = previous.filter((event) => !isPastDateKey(event.dateKey));
            return cleaned.length === previous.length ? previous : cleaned;
        });
    }, [upcomingClockMs]);

    useEffect(() => {
        if (Platform.OS !== 'android') {
            return;
        }

        const configureCalendarReminderChannel = async () => {
            try {
                await Notifications.setNotificationChannelAsync(CALENDAR_NOTIFICATION_CHANNEL_ID, {
                    name: 'calendar-events',
                    importance: Notifications.AndroidImportance.HIGH,
                    sound: 'default',
                    vibrationPattern: [0, 250, 250, 250],
                    enableVibrate: true,
                });
            } catch (error) {
                console.warn('Failed to configure calendar reminder channel.', error);
            }
        };

        configureCalendarReminderChannel();
    }, []);

    useEffect(() => {
        let isMounted = true;

        const loadPersistedEvents = async () => {
            try {
                const storedEvents = await AsyncStorage.getItem(CALENDAR_EVENTS_STORAGE_KEY);
                if (!isMounted || !storedEvents) {
                    return;
                }

                const parsed: unknown = JSON.parse(storedEvents);
                if (Array.isArray(parsed)) {
                // 1. Get the properly formatted stored events (this also tells TypeScript these are StudyEvents!)
                const validEvents = parsed.filter(isStoredStudyEvent);
                
                // 2. Filter out any events that happened in the past
                const cleanedEvents = validEvents.filter((event) => {
                    const [year, month, day] = event.dateKey.split('-').map(Number);
                    const eventDate = new Date(year, month - 1, day);
                    
                    return !isPastCalendarDate(eventDate);
                });
                
                // 3. Save the clean list to your state
                setEvents(cleanedEvents);
            }
            } catch (error) {
                console.warn('Failed to load persisted calendar events.', error);
            } finally {
                if (isMounted) {
                    hasHydratedEvents.current = true;
                }
            }
        };

        loadPersistedEvents();

        return () => {
            isMounted = false;
        };

        
    }, []);

    useEffect(() => {
        if (!hasHydratedEvents.current) {
            return;
        }

        const persistEvents = async () => {
            try {
                await AsyncStorage.setItem(CALENDAR_EVENTS_STORAGE_KEY, JSON.stringify(events));
            } catch (error) {
                console.warn('Failed to persist calendar events.', error);
            }
        };

        persistEvents();
    }, [events]);

    const openTimePicker = () => {
        const seedTime = eventTime ? parseTimeStringToDate(eventTime) : new Date();
        setPickerTime(seedTime);

        if (Platform.OS === 'ios') {
            setShowIosTimePickerModal(true);
            return;
        }

        setShowAndroidTimePicker(true);
    };

    const onAndroidTimeChange = (event: DateTimePickerEvent, date?: Date) => {
        setShowAndroidTimePicker(false);
        if (event.type === 'set' && date) {
            setEventTime(formatTimeForField(date));
            setPickerTime(date);
        }
    };

    const confirmIosTime = () => {
        setEventTime(formatTimeForField(pickerTime));
        setShowIosTimePickerModal(false);
    };

    const navigateToEventTechnique = (technique: string) => {
        if (isTechniqueNavigationLockedRef.current) {
            return;
        }

        const route = getTechniqueRoute(technique);
        if (!route) {
            Alert.alert('Technique unavailable', 'This technique does not have a dedicated screen yet.');
            return;
        }

        // Lock repeated taps briefly so we only push one technique screen.
        isTechniqueNavigationLockedRef.current = true;
        if (techniqueNavigationLockTimeoutRef.current) {
            clearTimeout(techniqueNavigationLockTimeoutRef.current);
        }
        techniqueNavigationLockTimeoutRef.current = setTimeout(() => {
            isTechniqueNavigationLockedRef.current = false;
            techniqueNavigationLockTimeoutRef.current = null;
        }, 500);

        router.push(route as any);
    };

    const deleteEventById = (event: StudyEvent) => {
        setEvents((previous) => previous.filter((item) => item.id !== event.id));

        if (event.reminderNotificationId) {
            void Notifications.cancelScheduledNotificationAsync(event.reminderNotificationId)
                .catch((error) => {
                    console.warn('Failed to cancel calendar event reminder.', error);
                });
        }
    };

    const confirmDeleteEvent = (event: StudyEvent) => {
        Alert.alert(
            'Delete event?',
            `Remove "${event.title}" from your calendar?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Delete',
                    style: 'destructive',
                    onPress: () => deleteEventById(event),
                },
            ]
        );
    };

    const handleAddEvent = (targetDate?: Date) => {
        const trimmedTitle = eventTitle.trim();
        const trimmedTime = eventTime.trim();
        const trimmedNotes = eventNotes.trim();
        const enteredDuration = Number(durationMinutes);
        const finalTargetDate = targetDate ?? selectedDate;

        if (isPastCalendarDate(finalTargetDate)) {
            Alert.alert('Past date blocked', 'Events can only be added to today or future dates.');
            return;
        }

        if (!trimmedTitle) {
            Alert.alert('Missing title', 'Please enter what you plan to study.');
            return;
        }

        if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(trimmedTime)) {
            Alert.alert('Invalid time', 'Enter time using 24-hour format (HH:MM), for example 14:30.');
            return;
        }

        if (!Number.isFinite(enteredDuration) || enteredDuration <= 0) {
            Alert.alert('Invalid duration', 'Please enter a duration in minutes greater than 0.');
            return;
        }

        const resolvedTechnique = selectedTechnique === 'Custom' ? customTechnique.trim() : selectedTechnique;
        if (!resolvedTechnique) {
            Alert.alert('Missing technique', 'Please choose a technique or provide a custom one.');
            return;
        }

        const resolvedDuration = enteredDuration;
        const techniqueSummary = '';
        const targetDateKey = formatDateKey(finalTargetDate);

        const newEvent: StudyEvent = {
            id: `${targetDateKey}-${Date.now()}`,
            title: trimmedTitle,
            dateKey: targetDateKey,
            time: trimmedTime,
            durationMinutes: resolvedDuration,
            technique: resolvedTechnique,
            techniqueSummary: techniqueSummary || undefined,
            notes: trimmedNotes || undefined,
        };

        setEvents((previous) => [...previous, newEvent]);
        void scheduleEventReminder(newEvent)
            .then((notificationId) => {
                if (!notificationId) {
                    return;
                }

                setEvents((previous) => previous.map((event) => {
                    if (event.id !== newEvent.id) {
                        return event;
                    }
                    return { ...event, reminderNotificationId: notificationId };
                }));
            })
            .catch((error) => {
                console.warn('Failed to schedule calendar event reminder.', error);
            });
        setSelectedDate(finalTargetDate);
        resetAddEventButtonPosition();
        setEventTitle('');
        setEventTime('');
        setDurationMinutes('45');
        setEventNotes('');
        if (selectedTechnique === 'Custom') {
            setCustomTechnique('');
        }
        setIsAddEventExpanded(false);
    };

    useEffect(() => {
        handleAddEventRef.current = handleAddEvent;
    }, [handleAddEvent]);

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
            const dayDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
            const dayDateKey = formatDateKey(dayDate);
            const usageLevel = getUsageIntensityLevel(dayDateKey);
            const usageColor = getUsageIntensityColor(dayDateKey);
            const hasUsageIntensity = usageLevel > 0;
            const needsHighContrastText = usageLevel >= 3;
            const showDefaultTodayHighlight = today && !hasUsageIntensity;
            
            days.push(
                <TouchableOpacity
                    key={day}
                    style={styles.dayCell}
                    // Update selected date when user taps a day
                    onPress={() => setSelectedDate(new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day))}
                    onLayout={(event) => onDayCellLayout(day, event)}
                >
                    {/* Day number with conditional styling for today/selected */}
                    <View style={[
                        styles.dayNumber,
                        hasUsageIntensity && { backgroundColor: usageColor },
                        showDefaultTodayHighlight && [styles.todayHighlight, { backgroundColor: colors.charcoal, borderColor: colors.charcoal }],
                        selected && !today && [styles.selectedDay, { backgroundColor: colors.charcoal }],
                        selected && today && [styles.selectedTodayRing, { borderColor: colors.charcoal }],
                    ]}>
                        <Text style={[
                            styles.dayText,
                            { color: colors.text },
                            showDefaultTodayHighlight && [styles.highlightedText, { color: isDark ? '#1A1D21' : organicTheme.bone }],
                            selected && !today && [styles.highlightedText, { color: isDark ? '#1A1D21' : organicTheme.bone }],
                            selected && today && [styles.highlightedText, { color: isDark ? '#1A1D21' : organicTheme.bone }],
                            hasUsageIntensity && needsHighContrastText && { color: isDark ? '#102218' : organicTheme.bone },
                        ]}>
                            {day}
                        </Text>
                    </View>
                    {/* Activity indicator dots - shows days with user-created study sessions */}
                    {hasEventsOnDay(day) && (
                        <View style={[styles.activityDot, { backgroundColor: colors.charcoal }]} />
                    )}
                </TouchableOpacity>
            );
        }
        
        return days;
    };

    const todayUsageLevel = getUsageIntensityLevel(formatDateKey(new Date()));
    const todayUsageColor = todayUsageLevel > 0 ? usageIntensityPalette[todayUsageLevel] : colors.green;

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

                        {/* Predictive workload overlay: persistent 14-day study load histogram */}
                        <ReviewHorizonHistogram events={events} />

                        {/* Day Names */}
                        <View style={styles.dayNamesRow}>
                            {dayNames.map((name) => (
                                <View key={name} style={styles.dayNameCell}>
                                    <Text style={[styles.dayNameText, { color: colors.text }]}>{name}</Text>
                                </View>
                            ))}
                        </View>

                        {/* Calendar Grid */}
                        <View ref={calendarGridRef} onLayout={onCalendarGridLayout} style={styles.calendarGrid}>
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
                        <View style={[styles.legendDot, { backgroundColor: todayUsageColor }]} />
                        <Text style={[styles.legendText, { color: colors.text }]}>Today usage</Text>
                    </View>
                    <View style={styles.usageScaleLegend}>
                        {[1, 2, 3, 4].map((level) => (
                            <View
                                key={`usage-scale-${level}`}
                                style={[styles.usageScaleDot, { backgroundColor: usageIntensityPalette[level] }]}
                            />
                        ))}
                        <Text style={[styles.legendText, { color: colors.text }]}>Low to high</Text>
                    </View>
                </View>

                {/* Study Sessions for Selected Date */}
                <View style={styles.sectionContainer}>
                    <View style={[styles.featurePanel, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                        <View style={styles.sectionHeaderRow}>
                            <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 0 }]}>Study Event</Text>
                            <TouchableOpacity
                                onPress={() => {
                                    setIsAddEventExpanded((prev) => {
                                        const next = !prev;
                                        if (next) {
                                            resetAddEventButtonPosition();
                                        }
                                        return next;
                                    });
                                }}
                                style={[styles.collapseButton, { backgroundColor: colors.iconBadge, borderColor: colors.cardBorder }]}
                            >
                                <Text style={[styles.collapseButtonText, { color: colors.text }]}>
                                    {isAddEventExpanded ? 'Cancel' : 'Add Event'}
                                </Text>
                                <MaterialIcons
                                    name={isAddEventExpanded ? 'expand-less' : 'add'}
                                    size={18}
                                    color={colors.text}
                                />
                            </TouchableOpacity>
                        </View>

                        {isAddEventExpanded && (
                    <View style={[styles.formCard, styles.embeddedFormCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                        <Text style={[styles.selectedDateText, { color: colors.text }]}>Date: {selectedDate.toLocaleDateString('en-US', {
                            month: 'long',
                            day: 'numeric',
                            year: 'numeric',
                        })}</Text>

                        <Text style={[styles.fieldLabel, { color: colors.text }]}>Session title</Text>
                        <TextInput
                            value={eventTitle}
                            onChangeText={setEventTitle}
                            placeholder="What are you studying?"
                            placeholderTextColor={isDark ? 'rgba(255,255,255,0.45)' : 'rgba(44, 62, 80, 0.45)'}
                            style={[
                                styles.textInput,
                                {
                                    color: colors.text,
                                    backgroundColor: colors.iconBadge,
                                    borderColor: colors.cardBorder,
                                },
                            ]}
                        />

                        <Text style={[styles.fieldLabel, { color: colors.text }]}>Technique</Text>
                        <View style={styles.techniqueWrap}>
                            {techniqueOptions.map((option) => {
                                const implemented = implementedTechniques.has(option);
                                const active = option === selectedTechnique;
                                return (
                                    <TouchableOpacity
                                        key={option}
                                        onPress={() => {
                                            if (implemented) {
                                                setSelectedTechnique(option);
                                            }
                                        }}
                                        disabled={!implemented}
                                        style={[
                                            styles.techniqueChip,
                                            !implemented && styles.techniqueChipDisabled,
                                            {
                                                backgroundColor: active && implemented ? colors.charcoal : colors.iconBadge,
                                                borderColor: colors.cardBorder,
                                            },
                                        ]}
                                    >
                                        <Text
                                            style={[
                                                styles.techniqueChipText,
                                                { color: active && implemented ? (isDark ? '#1A1D21' : organicTheme.bone) : colors.text },
                                                !implemented && styles.techniqueChipTextDisabled,
                                            ]}
                                        >
                                            {option}
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                        <Text style={[styles.disabledHintText, { color: colors.text }]}>Gray options are coming soon and are not selectable yet.</Text>

                        <Text style={[styles.fieldLabel, { color: colors.text }]}>Duration (min)</Text>
                        <TextInput
                            value={durationMinutes}
                            onChangeText={setDurationMinutes}
                            placeholder="45"
                            keyboardType="numeric"
                            placeholderTextColor={isDark ? 'rgba(255,255,255,0.45)' : 'rgba(44, 62, 80, 0.45)'}
                            style={[
                                styles.textInput,
                                {
                                    color: colors.text,
                                    backgroundColor: colors.iconBadge,
                                    borderColor: colors.cardBorder,
                                },
                            ]}
                        />

                        {selectedTechnique === 'Custom' && (
                            <TextInput
                                value={customTechnique}
                                onChangeText={setCustomTechnique}
                                placeholder="Enter custom technique"
                                placeholderTextColor={isDark ? 'rgba(255,255,255,0.45)' : 'rgba(44, 62, 80, 0.45)'}
                                style={[
                                    styles.textInput,
                                    {
                                        color: colors.text,
                                        backgroundColor: colors.iconBadge,
                                        borderColor: colors.cardBorder,
                                    },
                                ]}
                            />
                        )}

                        <Text style={[styles.fieldLabel, { color: colors.text }]}>Start time</Text>
                        <TouchableOpacity
                            onPress={openTimePicker}
                            style={[
                                styles.timePickerTrigger,
                                {
                                    backgroundColor: colors.iconBadge,
                                    borderColor: colors.cardBorder,
                                },
                            ]}
                        >
                            <View style={styles.timePickerTriggerLeft}>
                                <AntDesign name="clock-circle" size={14} color={colors.text} />
                                <Text style={[styles.timePickerTriggerText, { color: colors.text }]}>
                                    {eventTime || 'Select start time'}
                                </Text>
                            </View>
                            <MaterialIcons name="expand-more" size={20} color={colors.text} />
                        </TouchableOpacity>

                        <Text style={[styles.fieldLabel, { color: colors.text }]}>Notes (optional)</Text>
                        <TextInput
                            value={eventNotes}
                            onChangeText={setEventNotes}
                            placeholder="Add context, goals, or chapter details"
                            placeholderTextColor={isDark ? 'rgba(255,255,255,0.45)' : 'rgba(44, 62, 80, 0.45)'}
                            multiline
                            textAlignVertical="top"
                            style={[
                                styles.textInput,
                                styles.notesInput,
                                {
                                    color: colors.text,
                                    backgroundColor: colors.iconBadge,
                                    borderColor: colors.cardBorder,
                                },
                            ]}
                        />

                        <Animated.View
                            style={{
                                transform: addEventButtonPan.getTranslateTransform(),
                                zIndex: isDraggingAddEventButton ? 25 : 1,
                            }}
                            {...addEventButtonPanResponder.panHandlers}
                        >
                            <TouchableOpacity
                                onPress={() => handleAddEvent()}
                                style={[styles.addButton, { backgroundColor: colors.charcoal }]}
                            >
                                <Text style={[styles.addButtonText, { color: isDark ? '#1A1D21' : organicTheme.bone }]}>
                                    Add to Calendar
                                </Text>
                            </TouchableOpacity>
                        </Animated.View>

                        {showAndroidTimePicker && (
                            <DateTimePicker
                                value={pickerTime}
                                mode="time"
                                is24Hour
                                display="default"
                                onChange={onAndroidTimeChange}
                            />
                        )}

                        <Modal
                            visible={showIosTimePickerModal}
                            transparent
                            animationType="slide"
                            onRequestClose={() => setShowIosTimePickerModal(false)}
                        >
                            <View style={styles.modalBackdrop}>
                                <View style={[styles.modalCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                                    <View style={styles.modalHeader}>
                                        <TouchableOpacity onPress={() => setShowIosTimePickerModal(false)}>
                                            <Text style={[styles.modalButtonText, { color: colors.text }]}>Cancel</Text>
                                        </TouchableOpacity>
                                        <Text style={[styles.modalTitle, { color: colors.text }]}>Choose Time</Text>
                                        <TouchableOpacity onPress={confirmIosTime}>
                                            <Text style={[styles.modalButtonText, { color: colors.text }]}>Done</Text>
                                        </TouchableOpacity>
                                    </View>

                                    <DateTimePicker
                                        value={pickerTime}
                                        mode="time"
                                        is24Hour
                                        display="spinner"
                                        onChange={(_, date) => {
                                            if (date) {
                                                setPickerTime(date);
                                            }
                                        }}
                                        style={styles.iosSpinner}
                                    />
                                </View>
                            </View>
                        </Modal>
                    </View>
                        )}
                    </View>

                    <Text style={[styles.sectionTitle, { color: colors.text }]}>
                        {selectedDate.toLocaleDateString('en-US', { 
                            month: 'long', 
                            day: 'numeric', 
                            year: 'numeric' 
                        })}
                    </Text>

                    {selectedDateEvents.map((session) => (
                        <TouchableOpacity
                            key={session.id}
                            activeOpacity={0.9}
                            onPress={() => navigateToEventTechnique(session.technique)}
                            style={[
                                styles.sessionCard,
                                {
                                    backgroundColor: colors.card,
                                    borderColor: colors.cardBorder,
                                },
                            ]}
                        > 
                            <View style={[styles.sessionIconContainer, { backgroundColor: colors.iconBadge }]}>
                                {getTechniqueIcon(session.technique)}
                            </View>
                            <View style={styles.sessionDetails}>
                                <Text style={[styles.sessionTitle, { color: colors.text }]}>{session.title}</Text>
                                <Text style={[styles.sessionTechnique, { color: colors.text }]}>{session.technique}</Text>
                                {session.techniqueSummary ? (
                                    <Text style={[styles.sessionConfig, { color: colors.text }]}>{session.techniqueSummary}</Text>
                                ) : null}
                                <View style={styles.sessionMeta}>
                                    <AntDesign name="clock-circle" size={12} color={colors.text} style={{ opacity: 0.6 }} />
                                    <Text style={[styles.sessionTime, { color: colors.text }]}>{session.time}</Text>
                                    <Text style={[styles.sessionDuration, { color: colors.text }]}>• {formatMinutes(session.durationMinutes)}</Text>
                                </View>
                                {session.notes ? (
                                    <Text style={[styles.sessionNotes, { color: colors.text }]}>{session.notes}</Text>
                                ) : null}
                            </View>
                            <View style={styles.sessionActionColumn}>
                                <MaterialIcons
                                    name="chevron-right"
                                    size={24}
                                    color={colors.text}
                                    style={{ opacity: 0.4 }}
                                />
                                <TouchableOpacity
                                    onPress={(pressEvent) => {
                                        pressEvent.stopPropagation();
                                        confirmDeleteEvent(session);
                                    }}
                                    style={[
                                        styles.deleteEventButton,
                                        {
                                            backgroundColor: colors.iconBadge,
                                            borderColor: colors.cardBorder,
                                        },
                                    ]}
                                >
                                    <MaterialIcons name="delete-outline" size={16} color={colors.text} style={{ opacity: 0.9 }} />
                                </TouchableOpacity>
                            </View>
                        </TouchableOpacity>
                    ))}

                    {selectedDateEvents.length === 0 && (
                        <View style={[styles.emptyStateCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                            <MaterialIcons name="event-available" size={48} color={colors.text} style={{ opacity: 0.3 }} />
                            <Text style={[styles.emptyStateText, { color: colors.text }]}>No events for this day</Text>
                            <Text style={[styles.emptyStateSubtext, { color: colors.text }]}>Add a study event above and it will appear here.</Text>
                        </View>
                    )}
                </View>

                {/* Upcoming Events */}
                <View style={styles.sectionContainer}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>Upcoming Events</Text>
                    {upcomingEvents.map((event) => (
                        <View key={`upcoming-${event.id}`} style={[styles.sessionCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}> 
                            <View style={[styles.sessionIconContainer, { backgroundColor: colors.iconBadge }]}> 
                                {getTechniqueIcon(event.technique)}
                            </View>
                            <View style={styles.sessionDetails}>
                                <Text style={[styles.sessionTitle, { color: colors.text }]}>{event.title}</Text>
                                <Text style={[styles.sessionTechnique, { color: colors.text }]}>
                                    {event.dateKey} • {event.time} • {formatMinutes(event.durationMinutes)}
                                </Text>
                                {event.techniqueSummary ? (
                                    <Text style={[styles.sessionConfig, { color: colors.text }]}>{event.techniqueSummary}</Text>
                                ) : null}
                            </View>
                            <View style={styles.sessionActionColumn}>
                                <TouchableOpacity
                                    onPress={() => confirmDeleteEvent(event)}
                                    style={[
                                        styles.deleteEventButton,
                                        {
                                            backgroundColor: colors.iconBadge,
                                            borderColor: colors.cardBorder,
                                        },
                                    ]}
                                >
                                    <MaterialIcons name="delete-outline" size={16} color={colors.text} style={{ opacity: 0.9 }} />
                                </TouchableOpacity>
                            </View>
                        </View>
                    ))}

                    {upcomingEvents.length === 0 && (
                        <View style={[styles.emptyStateCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}> 
                            <MaterialIcons name="event-busy" size={40} color={colors.text} style={{ opacity: 0.3 }} />
                            <Text style={[styles.emptyStateText, { color: colors.text }]}>No upcoming events</Text>
                            <Text style={[styles.emptyStateSubtext, { color: colors.text }]}>Your next sessions will show up here.</Text>
                        </View>
                    )}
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
        overflow: 'visible',
    },
    dayCell: {
        width: '14.28%',
        aspectRatio: 1,
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        overflow: 'visible',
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
    selectedTodayRing: {
        borderWidth: 2,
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
    usageScaleLegend: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    legendDot: {
        width: 12,
        height: 12,
        borderRadius: 6,
    },
    usageScaleDot: {
        width: 10,
        height: 10,
        borderRadius: 5,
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
    featurePanel: {
        borderWidth: 1,
        borderRadius: 16,
        paddingHorizontal: 12,
        paddingTop: 12,
        paddingBottom: 8,
    },
    sectionHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 12,
    },
    collapseButton: {
        borderWidth: 1,
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 6,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 2,
    },
    collapseButtonText: {
        fontSize: 12,
        fontFamily: 'Lato_400Regular',
        fontWeight: '600',
    },
    formCard: {
        borderWidth: 1,
        borderRadius: 18,
        padding: 14,
        marginBottom: 20,
    },
    embeddedFormCard: {
        marginBottom: 6,
    },
    selectedDateText: {
        fontSize: 13,
        fontFamily: 'Lato_400Regular',
        opacity: 0.8,
        marginBottom: 10,
    },
    fieldLabel: {
        fontSize: 12,
        fontFamily: 'Lato_400Regular',
        opacity: 0.8,
        marginBottom: 6,
        marginTop: 8,
    },
    textInput: {
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 10,
        fontFamily: 'Lato_400Regular',
        fontSize: 14,
    },
    timePickerTrigger: {
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 12,
        paddingVertical: 12,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    timePickerTriggerLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
    },
    timePickerTriggerText: {
        fontFamily: 'Lato_400Regular',
        fontSize: 14,
    },
    modalBackdrop: {
        flex: 1,
        justifyContent: 'flex-end',
        backgroundColor: 'rgba(0,0,0,0.28)',
    },
    modalCard: {
        borderTopLeftRadius: 22,
        borderTopRightRadius: 22,
        borderWidth: 1,
        borderBottomWidth: 0,
        paddingBottom: 20,
    },
    modalHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 18,
        paddingTop: 14,
        paddingBottom: 10,
    },
    modalTitle: {
        fontFamily: 'PlayfairDisplay_400Regular',
        fontSize: 16,
    },
    modalButtonText: {
        fontFamily: 'Lato_400Regular',
        fontWeight: '600',
        fontSize: 14,
    },
    iosSpinner: {
        alignSelf: 'center',
    },
    notesInput: {
        minHeight: 80,
    },
    techniqueWrap: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 8,
    },
    techniqueChip: {
        borderWidth: 1,
        borderRadius: 20,
        paddingHorizontal: 10,
        paddingVertical: 7,
    },
    techniqueChipDisabled: {
        opacity: 0.45,
    },
    techniqueChipText: {
        fontSize: 12,
        fontFamily: 'Lato_400Regular',
    },
    techniqueChipTextDisabled: {
        opacity: 0.85,
    },
    disabledHintText: {
        fontSize: 11,
        fontFamily: 'Lato_400Regular',
        opacity: 0.65,
        marginTop: 8,
    },
    rowInputs: {
        flexDirection: 'row',
        gap: 10,
    },
    halfInput: {
        flex: 1,
    },
    thirdInput: {
        flex: 1,
    },
    calculatedPill: {
        borderWidth: 1,
        borderRadius: 12,
        minHeight: 42,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 12,
    },
    calculatedPillText: {
        fontSize: 13,
        fontFamily: 'Lato_400Regular',
        fontWeight: '600',
    },
    addButton: {
        width: '60%',
        marginTop: 14,
        borderRadius: 12,
        paddingVertical: 12,
        alignItems: 'center',
        justifyContent: 'center',
        alignSelf: 'center'
    },
    addButtonText: {
        fontSize: 14,
        fontFamily: 'Lato_400Regular',
        fontWeight: '600',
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
    sessionActionColumn: {
        alignSelf: 'stretch',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginLeft: 8,
        paddingVertical: 2,
    },
    deleteEventButton: {
        width: 30,
        height: 30,
        borderRadius: 15,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    sessionTitle: {
        fontSize: 16,
        fontFamily: 'Lato_400Regular',
        fontWeight: '600',
        color: organicTheme.dark,
    },
    sessionTechnique: {
        fontSize: 12,
        fontFamily: 'Lato_400Regular',
        opacity: 0.7,
        marginTop: 2,
    },
    sessionConfig: {
        fontSize: 12,
        fontFamily: 'Lato_400Regular',
        opacity: 0.65,
        marginTop: 3,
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
    rippleBadgeText: {
        fontSize: 11,
        fontFamily: 'Lato_400Regular',
        marginTop: 4,
        opacity: 0.72,
    },
    sessionNotes: {
        fontSize: 12,
        fontFamily: 'Lato_400Regular',
        opacity: 0.65,
        marginTop: 6,
        lineHeight: 18,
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