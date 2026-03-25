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
import DateTimePicker, { DateTimePickerEvent } from '@react-native-community/datetimepicker';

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
    metadataTags?: string[];
    isSystemBuffer?: boolean;
    isLocked?: boolean;
}

interface RippleAdjustedEvent extends StudyEvent {
    rippleOffsetMinutes: number;
    rippleStartMinutes: number;
    rippleTimeLabel: string;
}

interface TaskCapsulePlacement {
    id: string;
    title: string;
    dateKey: string;
    targetPomodoroCount: number;
}

interface TaskCapsuleTimerState {
    isRunning: boolean;
    startedAtMs: number | null;
    accumulatedMs: number;
}

interface UltradianPeak {
    id: string;
    startMinutes: number;
    endMinutes: number;
    totalMinutes: number;
    eventIds: string[];
    affinityTags: string[];
}

interface UltradianBand {
    id: string;
    type: 'peak' | 'trough';
    startMinutes: number;
    endMinutes: number;
    order: number;
}

const DEFAULT_POMODORO_FOCUS_MINUTES = 25;
const DEFAULT_RESTORATIVE_BREAK_MINUTES = 5;
const STRETCH_PIXELS_PER_OVERRUN_MINUTE = 2.5;
const MAX_OVERRUN_STRETCH_PIXELS = 88;
const MAX_PROGRESS_MARKERS_PER_DAY = 20;
const COGNITIVE_FLUSH_MINUTES = 10;
const ULTRADIAN_PEAK_MINUTES = 90;
const ULTRADIAN_TROUGH_MINUTES = 20;
const STANDARD_INCREMENT_MINUTES = 30;

const SUBJECT_KEYWORDS: Record<string, string[]> = {
    math: ['math', 'algebra', 'geometry', 'calculus', 'statistics', 'trigonometry'],
    language: ['spanish', 'french', 'english', 'grammar', 'vocabulary', 'literature'],
    science: ['physics', 'chemistry', 'biology', 'anatomy', 'ecology'],
    coding: ['coding', 'programming', 'typescript', 'javascript', 'python', 'java', 'react'],
    history: ['history', 'civics', 'geography', 'politics'],
};

const GENERIC_TAGS = new Set([
    'study',
    'session',
    'review',
    'practice',
    'notes',
    'focus',
    'active',
    'recall',
    'pomodoro',
    'spaced',
    'repetition',
    'deep',
    'work',
    'flashcards',
]);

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
    const [events, setEvents] = useState<StudyEvent[]>([]);
    const [isAddEventExpanded, setIsAddEventExpanded] = useState(false);
    const [isTaskCapsuleExpanded, setIsTaskCapsuleExpanded] = useState(false);
    const [scheduleViewMode, setScheduleViewMode] = useState<'standard' | 'ultradian'>('standard');

    // Elastic task capsule state: planning uses target pomodoro count instead of rigid end-time blocks.
    const [taskCapsuleTitle, setTaskCapsuleTitle] = useState('Focus Sprint');
    const [targetPomodoroCount, setTargetPomodoroCount] = useState(4);
    const [taskCapsulePlacements, setTaskCapsulePlacements] = useState<TaskCapsulePlacement[]>([]);
    const [taskCapsuleTimers, setTaskCapsuleTimers] = useState<Record<string, TaskCapsuleTimerState>>({});
    const [timerTickMs, setTimerTickMs] = useState(Date.now());
    const [isDraggingTaskCapsule, setIsDraggingTaskCapsule] = useState(false);
    const taskCapsulePan = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
    const calendarGridRef = useRef<View | null>(null);
    const calendarGridWindow = useRef<{ x: number; y: number; width: number; height: number } | null>(null);
    const dayCellLayouts = useRef<Record<number, { x: number; y: number; width: number; height: number }>>({});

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

    // Technique-specific options for richer scheduling.
    const [activeRecallMode, setActiveRecallMode] = useState<'Blurting' | 'Question Drill' | 'Teach Back'>('Blurting');
    const [activeRecallRounds, setActiveRecallRounds] = useState('3');
    const [activeRecallSource, setActiveRecallSource] = useState('');

    const [pomodoroFocusMinutes, setPomodoroFocusMinutes] = useState('25');
    const [pomodoroShortBreak, setPomodoroShortBreak] = useState('5');
    const [pomodoroLongBreak, setPomodoroLongBreak] = useState('15');
    const [pomodoroCycles, setPomodoroCycles] = useState('4');
    const [pomodoroGoal, setPomodoroGoal] = useState('');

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
    const techniqueOptions: StudyTechnique[] = ['Active Recall', 'Pomodoro', 'Spaced Repetition', 'Deep Work', 'Flashcards', 'Custom'];
    const implementedTechniques = new Set<StudyTechnique>(['Active Recall', 'Pomodoro', 'Custom']);
    const activeRecallModes: Array<'Blurting' | 'Question Drill' | 'Teach Back'> = ['Blurting', 'Question Drill', 'Teach Back'];

    const formatDateKey = (date: Date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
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

    const formatMinutesToTime = (totalMinutes: number) => {
        const normalized = ((totalMinutes % (24 * 60)) + (24 * 60)) % (24 * 60);
        const hours = Math.floor(normalized / 60);
        const minutes = normalized % 60;
        return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
    };

    const extractMetadataTags = (title: string, notes: string, technique: string) => {
        const source = `${title} ${notes} ${technique}`.toLowerCase();
        const tags = new Set<string>();

        Object.entries(SUBJECT_KEYWORDS).forEach(([subjectTag, keywords]) => {
            if (keywords.some((keyword) => source.includes(keyword))) {
                tags.add(subjectTag);
            }
        });

        source
            .split(/[^a-z0-9]+/)
            .filter((token) => token.length >= 4 && !GENERIC_TAGS.has(token))
            .slice(0, 8)
            .forEach((token) => tags.add(token));

        return Array.from(tags);
    };

    const getEventMetadataTags = (event: StudyEvent) => {
        if (event.metadataTags && event.metadataTags.length > 0) {
            return event.metadataTags;
        }
        return extractMetadataTags(event.title, event.notes ?? '', event.technique);
    };

    const shouldInsertCognitiveFlush = (leftEvent: StudyEvent, rightEvent: StudyEvent) => {
        if (leftEvent.isSystemBuffer || rightEvent.isSystemBuffer) {
            return false;
        }

        const leftTags = getEventMetadataTags(leftEvent);
        const rightTags = getEventMetadataTags(rightEvent);

        if (leftTags.length === 0 || rightTags.length === 0) {
            return false;
        }

        const overlap = leftTags.filter((tag) => rightTags.includes(tag)).length;
        return overlap === 0;
    };

    const selectedDateKey = useMemo(() => formatDateKey(selectedDate), [selectedDate]);

    const selectedDateEvents = useMemo(() => {
        return events
            .filter((event) => event.dateKey === selectedDateKey)
            .sort((a, b) => parseTimeToMinutes(a.time) - parseTimeToMinutes(b.time));
    }, [events, selectedDateKey]);

    const selectedDateTaskCapsules = useMemo(() => {
        return taskCapsulePlacements.filter((placement) => placement.dateKey === selectedDateKey);
    }, [taskCapsulePlacements, selectedDateKey]);

    const selectedDateRippleEvents = useMemo(() => {
        return buildRippleAdjustedEventsForDate(selectedDateKey, selectedDateEvents);
    }, [selectedDateEvents, selectedDateKey, taskCapsulePlacements, taskCapsuleTimers, timerTickMs]);

    const selectedDateUltradianPeaks = useMemo(() => {
        const focusEvents = selectedDateRippleEvents
            .filter((event) => !event.isSystemBuffer)
            .sort((a, b) => a.rippleStartMinutes - b.rippleStartMinutes);

        const peaks: UltradianPeak[] = [];
        let currentPeakEvents: RippleAdjustedEvent[] = [];
        let currentPeakMinutes = 0;

        const commitPeak = () => {
            if (currentPeakEvents.length === 0) {
                return;
            }

            const startMinutes = currentPeakEvents[0].rippleStartMinutes;
            const endMinutes = currentPeakEvents[currentPeakEvents.length - 1].rippleStartMinutes + currentPeakEvents[currentPeakEvents.length - 1].durationMinutes;
            const affinityTags = Array.from(
                new Set(currentPeakEvents.flatMap((event) => getEventMetadataTags(event).slice(0, 2)))
            ).slice(0, 3);

            peaks.push({
                id: `peak-${startMinutes}-${peaks.length}`,
                startMinutes,
                endMinutes,
                totalMinutes: currentPeakMinutes,
                eventIds: currentPeakEvents.map((event) => event.id),
                affinityTags,
            });

            currentPeakEvents = [];
            currentPeakMinutes = 0;
        };

        focusEvents.forEach((event) => {
            const exceedsPeak = currentPeakMinutes > 0 && currentPeakMinutes + event.durationMinutes > ULTRADIAN_PEAK_MINUTES;
            if (exceedsPeak) {
                commitPeak();
            }
            currentPeakEvents.push(event);
            currentPeakMinutes += event.durationMinutes;
        });

        commitPeak();
        return peaks;
    }, [selectedDateRippleEvents]);

    const selectedDatePeakByEventId = useMemo(() => {
        const indexMap = new Map<string, number>();
        selectedDateUltradianPeaks.forEach((peak, index) => {
            peak.eventIds.forEach((eventId) => indexMap.set(eventId, index + 1));
        });
        return indexMap;
    }, [selectedDateUltradianPeaks]);

    const selectedDateStandardTicks = useMemo(() => {
        if (selectedDateRippleEvents.length === 0) {
            return [] as number[];
        }

        const firstMinutes = Math.min(...selectedDateRippleEvents.map((event) => event.rippleStartMinutes));
        const lastMinutes = Math.max(
            ...selectedDateRippleEvents.map((event) => event.rippleStartMinutes + event.durationMinutes)
        );

        const startMinutes = Math.floor(firstMinutes / STANDARD_INCREMENT_MINUTES) * STANDARD_INCREMENT_MINUTES;
        const endMinutes = Math.ceil(lastMinutes / STANDARD_INCREMENT_MINUTES) * STANDARD_INCREMENT_MINUTES;
        const ticks: number[] = [];

        for (let cursor = startMinutes; cursor <= endMinutes; cursor += STANDARD_INCREMENT_MINUTES) {
            ticks.push(cursor);
        }

        return ticks;
    }, [selectedDateRippleEvents]);

    const selectedDateUltradianBands = useMemo(() => {
        if (selectedDateRippleEvents.length === 0) {
            return [] as UltradianBand[];
        }

        const firstMinutes = Math.min(...selectedDateRippleEvents.map((event) => event.rippleStartMinutes));
        const lastMinutes = Math.max(
            ...selectedDateRippleEvents.map((event) => event.rippleStartMinutes + event.durationMinutes)
        );

        let cursor = Math.floor(firstMinutes / STANDARD_INCREMENT_MINUTES) * STANDARD_INCREMENT_MINUTES;
        const timelineEnd = Math.max(lastMinutes, cursor + ULTRADIAN_PEAK_MINUTES + ULTRADIAN_TROUGH_MINUTES);
        const bands: UltradianBand[] = [];
        let peakOrder = 1;
        let troughOrder = 1;
        let isPeak = true;

        while (cursor < timelineEnd) {
            const duration = isPeak ? ULTRADIAN_PEAK_MINUTES : ULTRADIAN_TROUGH_MINUTES;
            const nextCursor = Math.min(timelineEnd, cursor + duration);
            bands.push({
                id: `${isPeak ? 'peak' : 'trough'}-${cursor}-${bands.length}`,
                type: isPeak ? 'peak' : 'trough',
                startMinutes: cursor,
                endMinutes: nextCursor,
                order: isPeak ? peakOrder++ : troughOrder++,
            });
            cursor = nextCursor;
            isPeak = !isPeak;
        }

        return bands;
    }, [selectedDateRippleEvents]);

    const upcomingEvents = useMemo(() => {
        const todayKey = formatDateKey(new Date());
        return events
            .filter((event) => event.dateKey >= todayKey)
            .sort((a, b) => {
                if (a.dateKey === b.dateKey) {
                    return parseTimeToMinutes(a.time) - parseTimeToMinutes(b.time);
                }
                return a.dateKey.localeCompare(b.dateKey);
            })
            .slice(0, 5);
    }, [events]);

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
        if (normalized.includes('flush')) {
            return <Ionicons name="water-outline" size={22} color={colors.text} />;
        }
        if (normalized.includes('recall')) {
            return <MaterialIcons name="psychology" size={22} color={colors.text} />;
        }
        return <AntDesign name="hourglass" size={22} color={colors.text} />;
    };

    const getAffinityScore = (leftEvent: StudyEvent, rightEvent: StudyEvent) => {
        const leftTags = getEventMetadataTags(leftEvent);
        const rightTags = getEventMetadataTags(rightEvent);
        if (leftTags.length === 0 || rightTags.length === 0) {
            return 0;
        }
        return leftTags.filter((tag) => rightTags.includes(tag)).length;
    };

    const handleAutoSchedule = () => {
        const dayEvents = events
            .filter((event) => event.dateKey === selectedDateKey && !event.isSystemBuffer)
            .sort((a, b) => parseTimeToMinutes(a.time) - parseTimeToMinutes(b.time));

        if (dayEvents.length < 2) {
            Alert.alert('Auto-Schedule', 'Add at least two events to build ultradian peaks.');
            return;
        }

        const baseStartMinutes = parseTimeToMinutes(dayEvents[0].time);
        const unscheduled = [...dayEvents];
        const peaks: StudyEvent[][] = [];

        while (unscheduled.length > 0) {
            const seedEvent = unscheduled.shift();
            if (!seedEvent) {
                break;
            }

            const currentPeak: StudyEvent[] = [seedEvent];
            let currentPeakMinutes = seedEvent.durationMinutes;

            while (unscheduled.length > 0) {
                let bestCandidateIndex = -1;
                let bestScore = -1;

                unscheduled.forEach((candidate, index) => {
                    if (currentPeakMinutes + candidate.durationMinutes > ULTRADIAN_PEAK_MINUTES) {
                        return;
                    }

                    const score = Math.max(...currentPeak.map((existing) => getAffinityScore(existing, candidate)));
                    if (score > bestScore) {
                        bestScore = score;
                        bestCandidateIndex = index;
                    }
                });

                if (bestCandidateIndex < 0 || bestScore <= 0) {
                    break;
                }

                const [nextEvent] = unscheduled.splice(bestCandidateIndex, 1);
                currentPeak.push(nextEvent);
                currentPeakMinutes += nextEvent.durationMinutes;
            }

            peaks.push(currentPeak);
        }

        let cursorMinutes = baseStartMinutes;
        const rescheduledById = new Map<string, StudyEvent>();

        peaks.forEach((peak) => {
            peak
                .sort((a, b) => {
                    const overlap = getAffinityScore(peak[0], b) - getAffinityScore(peak[0], a);
                    if (overlap !== 0) {
                        return overlap;
                    }
                    return parseTimeToMinutes(a.time) - parseTimeToMinutes(b.time);
                })
                .forEach((event) => {
                    const updatedEvent: StudyEvent = {
                        ...event,
                        time: formatMinutesToTime(cursorMinutes),
                    };
                    rescheduledById.set(event.id, updatedEvent);
                    cursorMinutes += event.durationMinutes;
                });
        });

        setEvents((previous) =>
            previous.map((event) => {
                const replacement = rescheduledById.get(event.id);
                return replacement ?? event;
            })
        );

        Alert.alert('Auto-Schedule Complete', 'High-affinity tasks were grouped into 90-minute ultradian peaks.');
    };

    const calculatePomodoroDuration = (focus: number, shortBreak: number, longBreak: number, cycles: number) => {
        if (cycles <= 0) {
            return 0;
        }
        const focusBlock = focus * cycles;
        const shortBreakBlock = shortBreak * Math.max(cycles - 1, 0);
        const longBreakBlock = cycles >= 4 ? longBreak : 0;
        return focusBlock + shortBreakBlock + longBreakBlock;
    };

    const hasEventsOnDay = (day: number) => {
        const dateKey = formatDateKey(new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day));
        return events.some((event) => event.dateKey === dateKey);
    };

    const getTaskPomodoroCountForDay = (day: number) => {
        const dateKey = formatDateKey(new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day));
        return taskCapsulePlacements
            .filter((placement) => placement.dateKey === dateKey)
            .reduce((total, placement) => total + placement.targetPomodoroCount, 0);
    };

    const getTaskCapsulesForDay = (day: number) => {
        const dateKey = formatDateKey(new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day));
        return taskCapsulePlacements.filter((placement) => placement.dateKey === dateKey);
    };

    function getCapsuleEstimateMs(targetCount: number) {
        return targetCount * DEFAULT_POMODORO_FOCUS_MINUTES * 60 * 1000;
    }

    function getCapsuleElapsedMs(capsuleId: string) {
        const timerState = taskCapsuleTimers[capsuleId];
        if (!timerState) {
            return 0;
        }

        if (!timerState.isRunning || !timerState.startedAtMs) {
            return timerState.accumulatedMs;
        }

        return timerState.accumulatedMs + Math.max(0, timerTickMs - timerState.startedAtMs);
    }

    function getCapsuleOverrunMs(capsule: TaskCapsulePlacement) {
        const elapsedMs = getCapsuleElapsedMs(capsule.id);
        return Math.max(0, elapsedMs - getCapsuleEstimateMs(capsule.targetPomodoroCount));
    }

    function buildRippleAdjustedEventsForDate(dateKey: string, dayEvents: StudyEvent[]): RippleAdjustedEvent[] {
        const sortedDayEvents = [...dayEvents].sort((a, b) => parseTimeToMinutes(a.time) - parseTimeToMinutes(b.time));
        const spacedDayEvents: StudyEvent[] = [];
        let autoSpacingOffsetMinutes = 0;

        sortedDayEvents.forEach((event, index) => {
            const adjustedEventStart = parseTimeToMinutes(event.time) + autoSpacingOffsetMinutes;

            if (index > 0) {
                const previousEvent = sortedDayEvents[index - 1];
                const previousAdjustedStart = parseTimeToMinutes(previousEvent.time) + autoSpacingOffsetMinutes;
                const previousAdjustedEnd = previousAdjustedStart + previousEvent.durationMinutes;
                const startsBackToBack = adjustedEventStart <= previousAdjustedEnd;

                if (startsBackToBack && shouldInsertCognitiveFlush(previousEvent, event)) {
                    const bufferStartMinutes = previousAdjustedEnd;
                    const bufferEvent: StudyEvent = {
                        id: `buffer-${previousEvent.id}-${event.id}`,
                        title: 'Cognitive Flush',
                        dateKey,
                        time: formatMinutesToTime(bufferStartMinutes),
                        durationMinutes: COGNITIVE_FLUSH_MINUTES,
                        technique: 'Cognitive Flush',
                        techniqueSummary: 'Locked 10-minute transition buffer',
                        notes: 'Auto-inserted between dissimilar subjects to reduce context-switch fatigue.',
                        metadataTags: ['cognitive-flush', 'transition'],
                        isSystemBuffer: true,
                        isLocked: true,
                    };

                    spacedDayEvents.push(bufferEvent);
                    autoSpacingOffsetMinutes += COGNITIVE_FLUSH_MINUTES;
                }
            }

            const eventWithAutoSpacing: StudyEvent = {
                ...event,
                time: formatMinutesToTime(parseTimeToMinutes(event.time) + autoSpacingOffsetMinutes),
            };
            spacedDayEvents.push(eventWithAutoSpacing);
        });

        const dayCapsules = taskCapsulePlacements.filter((capsule) => capsule.dateKey === dateKey);

        if (dayCapsules.length === 0) {
            return spacedDayEvents.map((event) => ({
                ...event,
                rippleOffsetMinutes: 0,
                rippleStartMinutes: parseTimeToMinutes(event.time),
                rippleTimeLabel: event.time,
            }));
        }

        const totalEstimateMinutes = dayCapsules.reduce(
            (sum, capsule) => sum + capsule.targetPomodoroCount * DEFAULT_POMODORO_FOCUS_MINUTES,
            0
        );
        const totalOverrunMinutes = dayCapsules.reduce((sum, capsule) => sum + getCapsuleOverrunMs(capsule) / 60000, 0);

        if (totalEstimateMinutes <= 0 || totalOverrunMinutes <= 0) {
            return spacedDayEvents.map((event) => ({
                ...event,
                rippleOffsetMinutes: 0,
                rippleStartMinutes: parseTimeToMinutes(event.time),
                rippleTimeLabel: event.time,
            }));
        }

        const earliestEventStart = spacedDayEvents.length > 0 ? parseTimeToMinutes(spacedDayEvents[0].time) : 9 * 60;
        const estimatedBoundaryMinutes = earliestEventStart + totalEstimateMinutes;
        const stretchedBoundaryMinutes = estimatedBoundaryMinutes + totalOverrunMinutes;

        let cumulativePushMinutes = 0;

        return spacedDayEvents.map((event) => {
            const originalStartMinutes = parseTimeToMinutes(event.time);
            let effectiveStartMinutes = originalStartMinutes + cumulativePushMinutes;

            // Ripple rule: when the liquid block stretches beyond estimate and hits the next event,
            // push that event and keep propagating to later events.
            if (originalStartMinutes >= estimatedBoundaryMinutes && effectiveStartMinutes < stretchedBoundaryMinutes) {
                const extraPush = stretchedBoundaryMinutes - effectiveStartMinutes;
                cumulativePushMinutes += extraPush;
                effectiveStartMinutes += extraPush;
            }

            return {
                ...event,
                rippleOffsetMinutes: cumulativePushMinutes,
                rippleStartMinutes: effectiveStartMinutes,
                rippleTimeLabel: formatMinutesToTime(effectiveStartMinutes),
            };
        });
    }

    const getDayElasticStretch = (day: number) => {
        const dayCapsules = getTaskCapsulesForDay(day);
        const totalTargetPomodoros = dayCapsules.reduce((sum, capsule) => sum + capsule.targetPomodoroCount, 0);
        const baseHeight = Math.min(44, 10 + totalTargetPomodoros * 3);
        const overrunMinutes = dayCapsules.reduce((sum, capsule) => sum + getCapsuleOverrunMs(capsule) / 60000, 0);
        const dynamicStretch = Math.min(MAX_OVERRUN_STRETCH_PIXELS, overrunMinutes * STRETCH_PIXELS_PER_OVERRUN_MINUTE);
        return {
            height: baseHeight + dynamicStretch,
            hasOverrun: overrunMinutes > 0,
            isRunning: dayCapsules.some((capsule) => taskCapsuleTimers[capsule.id]?.isRunning),
        };
    };

    const getDayCompletionMarkers = (day: number, blockHeight: number) => {
        const dayCapsules = getTaskCapsulesForDay(day);
        const elapsedMinutes = dayCapsules.reduce((sum, capsule) => sum + getCapsuleElapsedMs(capsule.id) / 60000, 0);
        const targetPomodoros = dayCapsules.reduce((sum, capsule) => sum + capsule.targetPomodoroCount, 0);

        if (elapsedMinutes <= 0 || targetPomodoros <= 0) {
            return [] as Array<{ key: string; top: number; type: 'pomodoro' | 'break' }>;
        }

        const cycleMinutes = DEFAULT_POMODORO_FOCUS_MINUTES + DEFAULT_RESTORATIVE_BREAK_MINUTES;
        const visualWindowMinutes = Math.max(targetPomodoros * cycleMinutes, elapsedMinutes, cycleMinutes);
        const markerCycles = Math.min(targetPomodoros + 6, Math.ceil(elapsedMinutes / cycleMinutes));
        const markers: Array<{ key: string; top: number; type: 'pomodoro' | 'break' }> = [];

        for (let cycle = 1; cycle <= markerCycles && markers.length < MAX_PROGRESS_MARKERS_PER_DAY; cycle++) {
            const pomodoroBoundary = (cycle - 1) * cycleMinutes + DEFAULT_POMODORO_FOCUS_MINUTES;
            const breakBoundary = cycle * cycleMinutes;

            if (pomodoroBoundary <= elapsedMinutes) {
                markers.push({
                    key: `p-${day}-${cycle}`,
                    top: Math.min(blockHeight - 2, (pomodoroBoundary / visualWindowMinutes) * blockHeight),
                    type: 'pomodoro',
                });
            }

            if (breakBoundary <= elapsedMinutes && markers.length < MAX_PROGRESS_MARKERS_PER_DAY) {
                markers.push({
                    key: `b-${day}-${cycle}`,
                    top: Math.min(blockHeight - 2, (breakBoundary / visualWindowMinutes) * blockHeight),
                    type: 'break',
                });
            }
        }

        return markers;
    };

    const formatElapsedClock = (elapsedMs: number) => {
        const totalSeconds = Math.max(0, Math.floor(elapsedMs / 1000));
        const hours = Math.floor(totalSeconds / 3600);
        const minutes = Math.floor((totalSeconds % 3600) / 60);
        const seconds = totalSeconds % 60;

        if (hours > 0) {
            return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        }

        return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    };

    const toggleCapsuleTimer = (capsuleId: string) => {
        const now = Date.now();
        setTaskCapsuleTimers((previous) => {
            const current = previous[capsuleId] ?? {
                isRunning: false,
                startedAtMs: null,
                accumulatedMs: 0,
            };

            if (current.isRunning && current.startedAtMs) {
                return {
                    ...previous,
                    [capsuleId]: {
                        isRunning: false,
                        startedAtMs: null,
                        accumulatedMs: current.accumulatedMs + Math.max(0, now - current.startedAtMs),
                    },
                };
            }

            return {
                ...previous,
                [capsuleId]: {
                    isRunning: true,
                    startedAtMs: now,
                    accumulatedMs: current.accumulatedMs,
                },
            };
        });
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

    const isPastCalendarDate = (date: Date) => {
        const today = new Date();
        const candidate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
        const normalizedToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
        return candidate < normalizedToday;
    };

    const addTaskCapsuleToDay = (day: number) => {
        const targetDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day);
        if (isPastCalendarDate(targetDate)) {
            Alert.alert('Past date blocked', 'Focus targets can only be added to today or future dates.');
            return;
        }

        const dateKey = formatDateKey(targetDate);
        const resolvedTitle = taskCapsuleTitle.trim() || 'Focus Sprint';
        setTaskCapsulePlacements((previous) => [
            ...previous,
            {
                id: `${dateKey}-${Date.now()}`,
                title: resolvedTitle,
                dateKey,
                targetPomodoroCount,
            },
        ]);
        setSelectedDate(targetDate);
        setIsTaskCapsuleExpanded(false);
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

    const taskCapsulePanResponder = useMemo(
        () => PanResponder.create({
            onStartShouldSetPanResponder: () => true,
            onMoveShouldSetPanResponder: (_, gestureState) => {
                return Math.abs(gestureState.dx) > 3 || Math.abs(gestureState.dy) > 3;
            },
            onPanResponderGrant: () => {
                // Re-measure right before drag to avoid stale coordinates after scrolling.
                measureCalendarGrid();
                setIsDraggingTaskCapsule(true);
            },
            onPanResponderTerminationRequest: () => false,
            onPanResponderMove: Animated.event(
                [null, { dx: taskCapsulePan.x, dy: taskCapsulePan.y }],
                { useNativeDriver: false }
            ),
            onPanResponderRelease: (_, gestureState) => {
                const droppedDay = getDropDayFromPoint(gestureState.moveX, gestureState.moveY);

                if (droppedDay) {
                    addTaskCapsuleToDay(droppedDay);
                }

                Animated.spring(taskCapsulePan, {
                    toValue: { x: 0, y: 0 },
                    useNativeDriver: false,
                    friction: 8,
                    tension: 80,
                }).start(() => setIsDraggingTaskCapsule(false));
            },
            onPanResponderTerminate: () => {
                Animated.spring(taskCapsulePan, {
                    toValue: { x: 0, y: 0 },
                    useNativeDriver: false,
                    friction: 8,
                    tension: 80,
                }).start(() => setIsDraggingTaskCapsule(false));
            },
        }),
        [daysInMonth, currentMonth, targetPomodoroCount, taskCapsuleTitle, taskCapsulePan]
    );

    useEffect(() => {
        dayCellLayouts.current = {};
        requestAnimationFrame(measureCalendarGrid);
    }, [currentMonth]);

    const hasRunningCapsule = useMemo(() => {
        return Object.values(taskCapsuleTimers).some((timerState) => timerState.isRunning);
    }, [taskCapsuleTimers]);

    useEffect(() => {
        if (!hasRunningCapsule) {
            return;
        }

        const tick = setInterval(() => {
            setTimerTickMs(Date.now());
        }, 1000);

        return () => clearInterval(tick);
    }, [hasRunningCapsule]);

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

    const handleAddEvent = () => {
        const trimmedTitle = eventTitle.trim();
        const trimmedTime = eventTime.trim();
        const trimmedNotes = eventNotes.trim();
        const enteredDuration = Number(durationMinutes);

        if (!trimmedTitle) {
            Alert.alert('Missing title', 'Please enter what you plan to study.');
            return;
        }

        if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(trimmedTime)) {
            Alert.alert('Invalid time', 'Enter time using 24-hour format (HH:MM), for example 14:30.');
            return;
        }

        if (!Number.isFinite(enteredDuration) || enteredDuration <= 0) {
            if (selectedTechnique !== 'Pomodoro') {
                Alert.alert('Invalid duration', 'Please enter a duration in minutes greater than 0.');
                return;
            }
        }

        const resolvedTechnique = selectedTechnique === 'Custom' ? customTechnique.trim() : selectedTechnique;
        if (!resolvedTechnique) {
            Alert.alert('Missing technique', 'Please choose a technique or provide a custom one.');
            return;
        }

        let resolvedDuration = enteredDuration;
        let techniqueSummary = '';

        if (selectedTechnique === 'Active Recall') {
            const rounds = Number(activeRecallRounds);
            const source = activeRecallSource.trim();

            if (!Number.isFinite(rounds) || rounds <= 0) {
                Alert.alert('Invalid rounds', 'Please enter recall rounds greater than 0.');
                return;
            }
            if (!source) {
                Alert.alert('Missing source', 'Please add material/source for active recall.');
                return;
            }
            if (!Number.isFinite(resolvedDuration) || resolvedDuration <= 0) {
                Alert.alert('Invalid duration', 'Please enter a duration in minutes for active recall.');
                return;
            }

            techniqueSummary = `${activeRecallMode} • ${rounds} rounds • ${source}`;
        }

        if (selectedTechnique === 'Pomodoro') {
            const focus = Number(pomodoroFocusMinutes);
            const shortBreak = Number(pomodoroShortBreak);
            const longBreak = Number(pomodoroLongBreak);
            const cycles = Number(pomodoroCycles);

            if (!Number.isFinite(focus) || focus <= 0 || !Number.isFinite(shortBreak) || shortBreak < 0 || !Number.isFinite(longBreak) || longBreak < 0 || !Number.isFinite(cycles) || cycles <= 0) {
                Alert.alert('Invalid Pomodoro settings', 'Use valid numbers for focus, breaks, and cycles.');
                return;
            }

            resolvedDuration = calculatePomodoroDuration(focus, shortBreak, longBreak, cycles);
            techniqueSummary = `${focus}/${shortBreak}/${longBreak} mins • ${cycles} cycles${pomodoroGoal.trim() ? ` • Goal: ${pomodoroGoal.trim()}` : ''}`;
        }

        if (selectedTechnique === 'Custom') {
            if (!Number.isFinite(resolvedDuration) || resolvedDuration <= 0) {
                Alert.alert('Invalid duration', 'Please enter a duration in minutes for this custom session.');
                return;
            }
        }

        const newEvent: StudyEvent = {
            id: `${selectedDateKey}-${Date.now()}`,
            title: trimmedTitle,
            dateKey: selectedDateKey,
            time: trimmedTime,
            durationMinutes: resolvedDuration,
            technique: resolvedTechnique,
            techniqueSummary: techniqueSummary || undefined,
            notes: trimmedNotes || undefined,
            metadataTags: extractMetadataTags(trimmedTitle, trimmedNotes, resolvedTechnique),
        };

        setEvents((previous) => [...previous, newEvent]);
        setEventTitle('');
        setEventTime('');
        setDurationMinutes('45');
        setEventNotes('');
        setActiveRecallSource('');
        setPomodoroGoal('');
        if (selectedTechnique === 'Custom') {
            setCustomTechnique('');
        }
        setIsAddEventExpanded(false);
    };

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
            const dayCapsules = getTaskCapsulesForDay(day);
            const dayTaskPomodoroCount = getTaskPomodoroCountForDay(day);
            const dayElasticState = getDayElasticStretch(day);
            const dayCompletionMarkers = dayElasticState.isRunning
                ? getDayCompletionMarkers(day, dayElasticState.height)
                : [];
            
            days.push(
                <TouchableOpacity
                    key={day}
                    style={styles.dayCell}
                    // Update selected date when user taps a day
                    onPress={() => setSelectedDate(new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day))}
                    onLayout={(event) => onDayCellLayout(day, event)}
                >
                    {dayCapsules.length > 0 && (
                        <View
                            pointerEvents="none"
                            style={[
                                styles.dayElasticBlock,
                                {
                                    height: dayElasticState.height,
                                    backgroundColor: dayElasticState.hasOverrun ? colors.green : colors.beige,
                                    borderColor: colors.cardBorder,
                                    opacity: dayElasticState.isRunning ? 0.9 : 0.65,
                                },
                            ]}
                        >
                            {dayCompletionMarkers.map((marker) => (
                                <View
                                    key={marker.key}
                                    style={[
                                        styles.dayCompletionLine,
                                        marker.type === 'pomodoro' ? styles.pomodoroCompletionLine : styles.breakCompletionLine,
                                        { top: marker.top },
                                    ]}
                                />
                            ))}
                        </View>
                    )}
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
                    {dayTaskPomodoroCount > 0 && (
                        <View style={[styles.taskPomodoroPill, { backgroundColor: colors.beige, borderColor: colors.cardBorder }]}>
                            <Text style={[styles.taskPomodoroPillText, { color: colors.text }]}>P{dayTaskPomodoroCount}</Text>
                        </View>
                    )}
                    {/* Activity indicator dots - shows days with user-created study sessions */}
                    {hasEventsOnDay(day) && (
                        <View style={[styles.activityDot, { backgroundColor: colors.charcoal }]} />
                    )}
                </TouchableOpacity>
            );
        }
        
        return days;
    };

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
                        <View style={[styles.legendDot, { backgroundColor: colors.green, borderWidth: 2, borderColor: colors.charcoal }]} />
                        <Text style={[styles.legendText, { color: colors.text }]}>Today</Text>
                    </View>
                    <View style={styles.legendItem}>
                        <View style={[styles.legendDot, { backgroundColor: colors.beige, borderWidth: 1, borderColor: colors.cardBorder }]} />
                        <Text style={[styles.legendText, { color: colors.text }]}>Task Capsule</Text>
                    </View>
                </View>

                {/* Draggable capsule for flexible pomodoro planning */}
                <View style={styles.sectionContainer}>
                    <View style={[styles.featurePanel, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                        <View style={styles.sectionHeaderRow}>
                            <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 0 }]}>Task Capsule</Text>
                            <TouchableOpacity
                                onPress={() => setIsTaskCapsuleExpanded((prev) => !prev)}
                                style={[styles.collapseButton, { backgroundColor: colors.iconBadge, borderColor: colors.cardBorder }]}
                            >
                                <Text style={[styles.collapseButtonText, { color: colors.text }]}>
                                    {isTaskCapsuleExpanded ? 'Cancel' : 'Add Task Capsule'}
                                </Text>
                                <MaterialIcons
                                    name={isTaskCapsuleExpanded ? 'expand-less' : 'add'}
                                    size={18}
                                    color={colors.text}
                                />
                            </TouchableOpacity>
                        </View>

                        {isTaskCapsuleExpanded && (
                        <View style={[styles.formCard, styles.embeddedFormCard, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                            <Text style={[styles.fieldLabel, { color: colors.text }]}>Capsule title</Text>
                            <TextInput
                                value={taskCapsuleTitle}
                                onChangeText={setTaskCapsuleTitle}
                                placeholder="Focus Sprint"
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

                            <Text style={[styles.fieldLabel, { color: colors.text }]}>target_pomodoro_count</Text>
                            <View style={styles.capsuleCounterRow}>
                                <TouchableOpacity
                                    onPress={() => setTargetPomodoroCount((count) => Math.max(1, count - 1))}
                                    style={[styles.counterButton, { backgroundColor: colors.iconBadge, borderColor: colors.cardBorder }]}
                                >
                                    <Text style={[styles.counterButtonText, { color: colors.text }]}>-</Text>
                                </TouchableOpacity>

                                <View style={[styles.counterValuePill, { backgroundColor: colors.beige, borderColor: colors.cardBorder }]}>
                                    <Text style={[styles.counterValueText, { color: colors.text }]}>{targetPomodoroCount}</Text>
                                </View>

                                <TouchableOpacity
                                    onPress={() => setTargetPomodoroCount((count) => Math.min(12, count + 1))}
                                    style={[styles.counterButton, { backgroundColor: colors.iconBadge, borderColor: colors.cardBorder }]}
                                >
                                    <Text style={[styles.counterButtonText, { color: colors.text }]}>+</Text>
                                </TouchableOpacity>
                            </View>

                            <Text style={[styles.dragHintText, { color: colors.text }]}>Drag the capsule onto any day in the month grid.</Text>

                            <View style={styles.taskCapsuleTrack}>
                                <Animated.View
                                    style={[
                                        styles.taskCapsule,
                                        {
                                            backgroundColor: colors.charcoal,
                                            transform: taskCapsulePan.getTranslateTransform(),
                                            zIndex: isDraggingTaskCapsule ? 20 : 1,
                                        },
                                    ]}
                                    {...taskCapsulePanResponder.panHandlers}
                                >
                                    <Text style={[styles.taskCapsuleTitle, { color: isDark ? '#1A1D21' : organicTheme.bone }]}>
                                        {taskCapsuleTitle.trim() || 'Focus Sprint'}
                                    </Text>
                                    <Text style={[styles.taskCapsuleMeta, { color: isDark ? '#1A1D21' : organicTheme.bone }]}>
                                        {targetPomodoroCount} pomodoros target
                                    </Text>
                                </Animated.View>
                            </View>
                        </View>
                        )}
                    </View>
                </View>

                {/* Study Sessions for Selected Date */}
                <View style={styles.sectionContainer}>
                    <View style={[styles.featurePanel, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                        <View style={styles.sectionHeaderRow}>
                            <Text style={[styles.sectionTitle, { color: colors.text, marginBottom: 0 }]}>Study Event</Text>
                            <TouchableOpacity
                                onPress={() => setIsAddEventExpanded((prev) => !prev)}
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

                        {selectedTechnique === 'Active Recall' && (
                            <View>
                                <Text style={[styles.fieldLabel, { color: colors.text }]}>Recall mode</Text>
                                <View style={styles.techniqueWrap}>
                                    {activeRecallModes.map((mode) => {
                                        const active = mode === activeRecallMode;
                                        return (
                                            <TouchableOpacity
                                                key={mode}
                                                onPress={() => setActiveRecallMode(mode)}
                                                style={[
                                                    styles.techniqueChip,
                                                    {
                                                        backgroundColor: active ? colors.charcoal : colors.iconBadge,
                                                        borderColor: colors.cardBorder,
                                                    },
                                                ]}
                                            >
                                                <Text style={[styles.techniqueChipText, { color: active ? (isDark ? '#1A1D21' : organicTheme.bone) : colors.text }]}>{mode}</Text>
                                            </TouchableOpacity>
                                        );
                                    })}
                                </View>

                                <View style={styles.rowInputs}>
                                    <View style={styles.halfInput}>
                                        <Text style={[styles.fieldLabel, { color: colors.text }]}>Rounds</Text>
                                        <TextInput
                                            value={activeRecallRounds}
                                            onChangeText={setActiveRecallRounds}
                                            keyboardType="numeric"
                                            placeholder="3"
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
                                    </View>
                                    <View style={styles.halfInput}>
                                        <Text style={[styles.fieldLabel, { color: colors.text }]}>Duration (min)</Text>
                                        <TextInput
                                            value={durationMinutes}
                                            onChangeText={setDurationMinutes}
                                            keyboardType="numeric"
                                            placeholder="45"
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
                                    </View>
                                </View>

                                <Text style={[styles.fieldLabel, { color: colors.text }]}>Material/source</Text>
                                <TextInput
                                    value={activeRecallSource}
                                    onChangeText={setActiveRecallSource}
                                    placeholder="e.g. Biology chapter 5 notes"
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
                            </View>
                        )}

                        {selectedTechnique === 'Pomodoro' && (
                            <View>
                                <Text style={[styles.fieldLabel, { color: colors.text }]}>Pomodoro setup</Text>
                                <View style={styles.rowInputs}>
                                    <View style={styles.thirdInput}>
                                        <Text style={[styles.fieldLabel, { color: colors.text }]}>Focus</Text>
                                        <TextInput
                                            value={pomodoroFocusMinutes}
                                            onChangeText={setPomodoroFocusMinutes}
                                            keyboardType="numeric"
                                            placeholder="25"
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
                                    </View>
                                    <View style={styles.thirdInput}>
                                        <Text style={[styles.fieldLabel, { color: colors.text }]}>Short break</Text>
                                        <TextInput
                                            value={pomodoroShortBreak}
                                            onChangeText={setPomodoroShortBreak}
                                            keyboardType="numeric"
                                            placeholder="5"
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
                                    </View>
                                    <View style={styles.thirdInput}>
                                        <Text style={[styles.fieldLabel, { color: colors.text }]}>Long break</Text>
                                        <TextInput
                                            value={pomodoroLongBreak}
                                            onChangeText={setPomodoroLongBreak}
                                            keyboardType="numeric"
                                            placeholder="15"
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
                                    </View>
                                </View>

                                <View style={styles.rowInputs}>
                                    <View style={styles.halfInput}>
                                        <Text style={[styles.fieldLabel, { color: colors.text }]}>Cycles</Text>
                                        <TextInput
                                            value={pomodoroCycles}
                                            onChangeText={setPomodoroCycles}
                                            keyboardType="numeric"
                                            placeholder="4"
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
                                    </View>
                                    <View style={styles.halfInput}>
                                        <Text style={[styles.fieldLabel, { color: colors.text }]}>Auto duration</Text>
                                        <View style={[styles.calculatedPill, { borderColor: colors.cardBorder, backgroundColor: colors.iconBadge }]}>
                                            <Text style={[styles.calculatedPillText, { color: colors.text }]}>
                                                {formatMinutes(calculatePomodoroDuration(Number(pomodoroFocusMinutes), Number(pomodoroShortBreak), Number(pomodoroLongBreak), Number(pomodoroCycles)))}
                                            </Text>
                                        </View>
                                    </View>
                                </View>

                                <Text style={[styles.fieldLabel, { color: colors.text }]}>Session goal (optional)</Text>
                                <TextInput
                                    value={pomodoroGoal}
                                    onChangeText={setPomodoroGoal}
                                    placeholder="e.g. Finish 2 calculus problem sets"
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
                            </View>
                        )}

                        {selectedTechnique === 'Custom' && (
                            <View>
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
                            </View>
                        )}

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

                        <TouchableOpacity
                            onPress={handleAddEvent}
                            style={[styles.addButton, { backgroundColor: colors.charcoal }]}
                        >
                            <Text style={[styles.addButtonText, { color: isDark ? '#1A1D21' : organicTheme.bone }]}>Add to Calendar</Text>
                        </TouchableOpacity>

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

                    <View style={styles.autoscheduleRow}>
                        <TouchableOpacity
                            onPress={handleAutoSchedule}
                            style={[
                                styles.autoScheduleButton,
                                {
                                    backgroundColor: colors.blue,
                                    borderColor: colors.cardBorder,
                                },
                            ]}
                        >
                            <Ionicons name="flash-outline" size={14} color={colors.text} />
                            <Text style={[styles.autoScheduleButtonText, { color: colors.text }]}>Auto-Schedule</Text>
                        </TouchableOpacity>
                    </View>

                    <View style={styles.viewModeRow}>
                        <TouchableOpacity
                            onPress={() => setScheduleViewMode('standard')}
                            style={[
                                styles.viewModeChip,
                                {
                                    backgroundColor: scheduleViewMode === 'standard' ? colors.green : colors.iconBadge,
                                    borderColor: colors.cardBorder,
                                },
                            ]}
                        >
                            <Text style={[styles.viewModeChipText, { color: colors.text }]}>30-min Standard</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            onPress={() => setScheduleViewMode('ultradian')}
                            style={[
                                styles.viewModeChip,
                                {
                                    backgroundColor: scheduleViewMode === 'ultradian' ? colors.blue : colors.iconBadge,
                                    borderColor: colors.cardBorder,
                                },
                            ]}
                        >
                            <Text style={[styles.viewModeChipText, { color: colors.text }]}>90/20 Ultradian</Text>
                        </TouchableOpacity>
                    </View>

                    {scheduleViewMode === 'standard' && selectedDateStandardTicks.length > 0 && (
                        <View style={styles.standardTickList}>
                            {selectedDateStandardTicks.map((tickMinutes) => (
                                <View
                                    key={`tick-${tickMinutes}`}
                                    style={[
                                        styles.standardTickChip,
                                        { backgroundColor: colors.iconBadge, borderColor: colors.cardBorder },
                                    ]}
                                >
                                    <Text style={[styles.standardTickText, { color: colors.text }]}>{formatMinutesToTime(tickMinutes)}</Text>
                                </View>
                            ))}
                        </View>
                    )}

                    {scheduleViewMode === 'ultradian' && selectedDateUltradianBands.length > 0 && (
                        <View style={styles.ultradianBandList}>
                            {selectedDateUltradianBands.map((band) => (
                                <View
                                    key={band.id}
                                    style={[
                                        styles.ultradianBandCard,
                                        {
                                            backgroundColor: band.type === 'peak' ? colors.blue : colors.beige,
                                            borderColor: colors.cardBorder,
                                        },
                                    ]}
                                >
                                    <Text style={[styles.ultradianBandTitle, { color: colors.text }]}>
                                        {band.type === 'peak' ? `Peak ${band.order}` : `Trough ${band.order}`}
                                    </Text>
                                    <Text style={[styles.ultradianBandMeta, { color: colors.text }]}>
                                        {formatMinutesToTime(band.startMinutes)} - {formatMinutesToTime(band.endMinutes)}
                                    </Text>
                                </View>
                            ))}
                        </View>
                    )}

                    {scheduleViewMode === 'ultradian' && selectedDateUltradianPeaks.length > 0 && (
                        <View style={styles.ultradianPeakList}>
                            {selectedDateUltradianPeaks.map((peak, index) => (
                                <View
                                    key={peak.id}
                                    style={[
                                        styles.ultradianPeakCard,
                                        {
                                            backgroundColor: colors.iconBadge,
                                            borderColor: colors.cardBorder,
                                        },
                                    ]}
                                >
                                    <Text style={[styles.ultradianPeakTitle, { color: colors.text }]}>Ultradian Peak {index + 1}</Text>
                                    <Text style={[styles.ultradianPeakMeta, { color: colors.text }]}>
                                        {formatMinutesToTime(peak.startMinutes)} - {formatMinutesToTime(peak.endMinutes)} • {formatMinutes(peak.totalMinutes)}
                                    </Text>
                                    {peak.affinityTags.length > 0 ? (
                                        <Text style={[styles.ultradianPeakTagText, { color: colors.text }]}>Affinity: {peak.affinityTags.join(' • ')}</Text>
                                    ) : null}
                                </View>
                            ))}
                        </View>
                    )}

                    {selectedDateTaskCapsules.length > 0 && (
                        <View style={styles.dateCapsuleList}>
                            {selectedDateTaskCapsules.map((capsule) => {
                                const estimateMs = getCapsuleEstimateMs(capsule.targetPomodoroCount);
                                const elapsedMs = getCapsuleElapsedMs(capsule.id);
                                const overrunMs = Math.max(0, elapsedMs - estimateMs);
                                const isRunning = taskCapsuleTimers[capsule.id]?.isRunning ?? false;

                                return (
                                    <TouchableOpacity
                                        key={capsule.id}
                                        onLongPress={() => toggleCapsuleTimer(capsule.id)}
                                        activeOpacity={0.9}
                                        style={[
                                            styles.dateCapsuleChip,
                                            {
                                                backgroundColor: colors.beige,
                                                borderColor: isRunning ? colors.green : colors.cardBorder,
                                            },
                                        ]}
                                    >
                                        <View style={styles.dateCapsuleHeaderRow}>
                                            <Text style={[styles.dateCapsuleChipText, { color: colors.text }]}>
                                                {capsule.title} • target_pomodoro_count: {capsule.targetPomodoroCount}
                                            </Text>
                                            <TouchableOpacity
                                                onPress={() => toggleCapsuleTimer(capsule.id)}
                                                style={[
                                                    styles.capsuleTimerButton,
                                                    {
                                                        backgroundColor: isRunning ? colors.green : colors.charcoal,
                                                        borderColor: colors.cardBorder,
                                                    },
                                                ]}
                                            >
                                                <Text
                                                    style={[
                                                        styles.capsuleTimerButtonText,
                                                        { color: isDark ? '#1A1D21' : organicTheme.bone },
                                                    ]}
                                                >
                                                    {isRunning ? 'Stop' : 'Start'}
                                                </Text>
                                            </TouchableOpacity>
                                        </View>

                                        <Text style={[styles.dateCapsuleMetaText, { color: colors.text }]}>
                                            Estimate {formatElapsedClock(estimateMs)} • Elapsed {formatElapsedClock(elapsedMs)}
                                            {overrunMs > 0 ? ` • Overrun ${formatElapsedClock(overrunMs)}` : ''}
                                        </Text>
                                        <Text style={[styles.dateCapsuleHintText, { color: colors.text }]}>
                                            Long-press or tap Start/Stop to drive elastic stretch.
                                        </Text>
                                    </TouchableOpacity>
                                );
                            })}
                        </View>
                    )}

                    {selectedDateRippleEvents.map((session) => (
                        <View
                            key={session.id}
                            style={[
                                styles.sessionCard,
                                session.isSystemBuffer ? styles.cognitiveFlushCard : null,
                                {
                                    backgroundColor: colors.card,
                                    borderColor: session.isSystemBuffer
                                        ? colors.blue
                                        : session.rippleOffsetMinutes > 0
                                            ? colors.green
                                            : colors.cardBorder,
                                    marginTop: session.rippleOffsetMinutes > 0 ? Math.min(34, session.rippleOffsetMinutes * 0.4) : 0,
                                },
                            ]}
                        > 
                            <View style={[styles.sessionIconContainer, { backgroundColor: colors.iconBadge }]}>
                                {getTechniqueIcon(session.technique)}
                            </View>
                            <View style={styles.sessionDetails}>
                                <Text style={[styles.sessionTitle, { color: colors.text }]}>{session.title}</Text>
                                {!session.isSystemBuffer && selectedDatePeakByEventId.has(session.id) ? (
                                    <Text style={[styles.ultradianPeakBadge, { color: colors.text }]}>Peak {selectedDatePeakByEventId.get(session.id)}</Text>
                                ) : null}
                                <Text style={[styles.sessionTechnique, { color: colors.text }]}>{session.technique}</Text>
                                {session.techniqueSummary ? (
                                    <Text style={[styles.sessionConfig, { color: colors.text }]}>{session.techniqueSummary}</Text>
                                ) : null}
                                <View style={styles.sessionMeta}>
                                    <AntDesign name="clock-circle" size={12} color={colors.text} style={{ opacity: 0.6 }} />
                                    <Text style={[styles.sessionTime, { color: colors.text }]}>{session.rippleTimeLabel}</Text>
                                    <Text style={[styles.sessionDuration, { color: colors.text }]}>• {formatMinutes(session.durationMinutes)}</Text>
                                </View>
                                {session.rippleOffsetMinutes > 0 ? (
                                    <Text style={[styles.rippleBadgeText, { color: colors.text }]}>Ripple push +{Math.round(session.rippleOffsetMinutes)}m</Text>
                                ) : null}
                                {session.isSystemBuffer ? (
                                    <Text style={[styles.rippleBadgeText, { color: colors.text }]}>Non-deletable system buffer</Text>
                                ) : null}
                                {session.notes ? (
                                    <Text style={[styles.sessionNotes, { color: colors.text }]}>{session.notes}</Text>
                                ) : null}
                            </View>
                            <MaterialIcons
                                name={session.isSystemBuffer ? 'lock' : 'chevron-right'}
                                size={24}
                                color={colors.text}
                                style={{ opacity: 0.4 }}
                            />
                        </View>
                    ))}

                    {selectedDateRippleEvents.length === 0 && (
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

                {/* Stats Summary */}
                <View style={styles.statsContainer}>
                    <Text style={[styles.sectionTitle, { color: colors.text }]}>This Month</Text>
                    <View style={styles.statsRow}>
                        <View style={[styles.miniStatCard, { backgroundColor: colors.green }]}>
                            <View style={[styles.iconBadge, { backgroundColor: colors.iconBadge }]}>
                                <MaterialIcons name="event-available" size={20} color={colors.text} />
                            </View>
                            <Text style={[styles.miniStatNumber, { color: colors.text }]}>{monthlyStudyDays}</Text>
                            <Text style={[styles.miniStatLabel, { color: colors.text }]}>Study Days</Text>
                        </View>

                        <View style={[styles.miniStatCard, { backgroundColor: colors.beige }]}>
                            <View style={[styles.iconBadge, { backgroundColor: colors.iconBadge }]}>
                                <AntDesign name="clock-circle" size={20} color={colors.text} />
                            </View>
                            <Text style={[styles.miniStatNumber, { color: colors.text }]}>{formatMinutes(monthlyTotalMinutes)}</Text>
                            <Text style={[styles.miniStatLabel, { color: colors.text }]}>Total Time</Text>
                        </View>

                        <View style={[styles.miniStatCard, { backgroundColor: colors.blue }]}>
                            <View style={[styles.iconBadge, { backgroundColor: colors.iconBadge }]}>
                                <Ionicons name="trending-up" size={20} color={colors.text} />
                            </View>
                            <Text style={[styles.miniStatNumber, { color: colors.text }]}>{formatMinutes(monthlyAverageMinutes)}</Text>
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
        fontSize: 25,
        fontFamily: 'PlayfairDisplay_400Regular',
        color: organicTheme.dark,
        lineHeight: 26,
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
    dayElasticBlock: {
        position: 'absolute',
        width: 16,
        top: 22,
        borderWidth: 1,
        borderRadius: 10,
        zIndex: 0,
        overflow: 'hidden',
    },
    dayCompletionLine: {
        position: 'absolute',
        left: 2,
        right: 2,
    },
    pomodoroCompletionLine: {
        height: 1.5,
        backgroundColor: 'rgba(44, 62, 80, 0.55)',
    },
    breakCompletionLine: {
        borderTopWidth: 1,
        borderStyle: 'dashed',
        borderColor: 'rgba(44, 62, 80, 0.7)',
    },
    taskPomodoroPill: {
        position: 'absolute',
        top: 6,
        right: 6,
        borderWidth: 1,
        borderRadius: 10,
        paddingHorizontal: 5,
        paddingVertical: 1,
    },
    taskPomodoroPillText: {
        fontSize: 10,
        fontFamily: 'Lato_400Regular',
        fontWeight: '700',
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
    autoscheduleRow: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        marginBottom: 10,
    },
    viewModeRow: {
        flexDirection: 'row',
        gap: 8,
        marginBottom: 10,
    },
    viewModeChip: {
        borderWidth: 1,
        borderRadius: 999,
        paddingHorizontal: 12,
        paddingVertical: 7,
    },
    viewModeChipText: {
        fontSize: 12,
        fontFamily: 'Lato_400Regular',
        fontWeight: '700',
    },
    autoScheduleButton: {
        borderWidth: 1,
        borderRadius: 999,
        paddingHorizontal: 12,
        paddingVertical: 7,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    autoScheduleButtonText: {
        fontSize: 12,
        fontFamily: 'Lato_400Regular',
        fontWeight: '700',
    },
    standardTickList: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 6,
        marginBottom: 12,
    },
    standardTickChip: {
        borderWidth: 1,
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 5,
    },
    standardTickText: {
        fontSize: 11,
        fontFamily: 'Lato_400Regular',
        opacity: 0.78,
    },
    ultradianBandList: {
        gap: 8,
        marginBottom: 12,
    },
    ultradianBandCard: {
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 10,
        paddingVertical: 8,
    },
    ultradianBandTitle: {
        fontSize: 12,
        fontFamily: 'Lato_400Regular',
        fontWeight: '700',
    },
    ultradianBandMeta: {
        fontSize: 11,
        fontFamily: 'Lato_400Regular',
        opacity: 0.72,
        marginTop: 2,
    },
    ultradianPeakList: {
        gap: 8,
        marginBottom: 12,
    },
    ultradianPeakCard: {
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 10,
        paddingVertical: 9,
    },
    ultradianPeakTitle: {
        fontSize: 12,
        fontFamily: 'Lato_400Regular',
        fontWeight: '700',
    },
    ultradianPeakMeta: {
        fontSize: 11,
        fontFamily: 'Lato_400Regular',
        opacity: 0.72,
        marginTop: 2,
    },
    ultradianPeakTagText: {
        fontSize: 11,
        fontFamily: 'Lato_400Regular',
        opacity: 0.72,
        marginTop: 2,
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
        marginTop: 14,
        borderRadius: 12,
        paddingVertical: 12,
        alignItems: 'center',
        justifyContent: 'center',
    },
    addButtonText: {
        fontSize: 14,
        fontFamily: 'Lato_400Regular',
        fontWeight: '600',
    },
    capsuleCounterRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        marginBottom: 12,
    },
    counterButton: {
        width: 38,
        height: 38,
        borderRadius: 19,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
    },
    counterButtonText: {
        fontSize: 24,
        lineHeight: 26,
        fontFamily: 'Lato_400Regular',
    },
    counterValuePill: {
        minWidth: 70,
        borderRadius: 12,
        borderWidth: 1,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: 14,
        paddingVertical: 10,
    },
    counterValueText: {
        fontSize: 16,
        fontFamily: 'PlayfairDisplay_400Regular',
        fontWeight: '700',
    },
    dragHintText: {
        fontSize: 12,
        fontFamily: 'Lato_400Regular',
        opacity: 0.65,
        marginBottom: 10,
    },
    taskCapsuleTrack: {
        minHeight: 70,
        justifyContent: 'center',
        alignItems: 'flex-start',
    },
    taskCapsule: {
        borderRadius: 16,
        paddingHorizontal: 14,
        paddingVertical: 12,
        shadowColor: '#000',
        shadowOpacity: 0.15,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 4 },
        elevation: 4,
    },
    taskCapsuleTitle: {
        fontSize: 14,
        fontFamily: 'Lato_400Regular',
        fontWeight: '700',
    },
    taskCapsuleMeta: {
        fontSize: 11,
        fontFamily: 'Lato_400Regular',
        marginTop: 2,
        opacity: 0.9,
    },
    dateCapsuleList: {
        gap: 8,
        marginBottom: 12,
    },
    dateCapsuleChip: {
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 10,
        paddingVertical: 8,
    },
    dateCapsuleHeaderRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
    },
    dateCapsuleChipText: {
        fontSize: 12,
        fontFamily: 'Lato_400Regular',
        fontWeight: '600',
        flex: 1,
    },
    capsuleTimerButton: {
        borderWidth: 1,
        borderRadius: 999,
        paddingHorizontal: 10,
        paddingVertical: 5,
    },
    capsuleTimerButtonText: {
        fontSize: 11,
        fontFamily: 'Lato_400Regular',
        fontWeight: '700',
    },
    dateCapsuleMetaText: {
        fontSize: 11,
        fontFamily: 'Lato_400Regular',
        opacity: 0.78,
        marginTop: 6,
    },
    dateCapsuleHintText: {
        fontSize: 11,
        fontFamily: 'Lato_400Regular',
        opacity: 0.65,
        marginTop: 4,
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
    cognitiveFlushCard: {
        borderStyle: 'dashed',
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
    sessionTechnique: {
        fontSize: 12,
        fontFamily: 'Lato_400Regular',
        opacity: 0.7,
        marginTop: 2,
    },
    ultradianPeakBadge: {
        fontSize: 11,
        fontFamily: 'Lato_400Regular',
        marginTop: 2,
        opacity: 0.8,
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