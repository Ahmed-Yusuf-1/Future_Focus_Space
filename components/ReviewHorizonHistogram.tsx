import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTheme } from './ThemeContext';

type HistogramEvent = {
    dateKey: string;
    durationMinutes: number;
};

type HistogramPoint = {
    dateKey: string;
    label: string;
    totalMinutes: number;
};

type ReviewHorizonHistogramProps = {
    events: HistogramEvent[];
};

const STORAGE_KEY = '@focus_space_review_horizon_histogram_v1';
const HORIZON_DAYS = 14;

const formatDateKey = (date: Date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

const buildHorizonDates = () => {
    const today = new Date();
    const points: Array<{ dateKey: string; label: string }> = [];

    for (let offset = 0; offset < HORIZON_DAYS; offset += 1) {
        const next = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
        points.push({
            dateKey: formatDateKey(next),
            label: `${next.getMonth() + 1}/${next.getDate()}`,
        });
    }

    return points;
};

/**
 * ReviewHorizonHistogram
 *
 * Displays a persistent 14-day workload preview.
 * Persistence is used as a safety net: if events are not yet loaded, we still
 * render the last known workload so users do not see an empty reset every time.
 */
export default function ReviewHorizonHistogram({ events }: ReviewHorizonHistogramProps) {
    const { colors, isDark } = useTheme();
    const [storedPoints, setStoredPoints] = useState<HistogramPoint[]>([]);
    const [hydrated, setHydrated] = useState(false);

    // Step 1 of persistence: read the last snapshot once on mount.
    useEffect(() => {
        let isMounted = true;

        const loadStoredPoints = async () => {
            try {
                const raw = await AsyncStorage.getItem(STORAGE_KEY);
                if (!raw || !isMounted) {
                    return;
                }

                const parsed = JSON.parse(raw);
                if (!Array.isArray(parsed)) {
                    return;
                }

                const safePoints: HistogramPoint[] = parsed
                    .filter((item) => item && typeof item.dateKey === 'string' && typeof item.label === 'string')
                    .map((item) => ({
                        dateKey: item.dateKey,
                        label: item.label,
                        totalMinutes: Number(item.totalMinutes) > 0 ? Number(item.totalMinutes) : 0,
                    }));

                setStoredPoints(safePoints);
            } catch {
                // Ignore malformed storage. We can recover with fresh calculations.
            } finally {
                if (isMounted) {
                    setHydrated(true);
                }
            }
        };

        loadStoredPoints();

        return () => {
            isMounted = false;
        };
    }, []);

    const histogramPoints = useMemo(() => {
        const horizonDates = buildHorizonDates();

        // Fast lookup tables keep the transformation readable and inexpensive.
        const storedMap = new Map(storedPoints.map((point) => [point.dateKey, point.totalMinutes]));
        const incomingMap = new Map<string, number>();

        for (const event of events) {
            if (!event?.dateKey || !Number.isFinite(event.durationMinutes)) {
                continue;
            }
            const current = incomingMap.get(event.dateKey) ?? 0;
            incomingMap.set(event.dateKey, current + Math.max(0, event.durationMinutes));
        }

        const hasIncomingEvents = events.length > 0;

        // Simple rule:
        // - If we have event data, trust fresh totals.
        // - If we do not, fall back to persisted totals to keep the chart stable.
        return horizonDates.map(({ dateKey, label }) => ({
            dateKey,
            label,
            totalMinutes: hasIncomingEvents
                ? incomingMap.get(dateKey) ?? 0
                : storedMap.get(dateKey) ?? 0,
        }));
    }, [events, storedPoints]);

    // Step 2 of persistence: save current horizon after hydration.
    useEffect(() => {
        if (!hydrated) {
            return;
        }

        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(histogramPoints)).catch(() => {
            // Ignore write failures; chart remains functional in-memory.
        });
    }, [histogramPoints, hydrated]);

    const maxMinutes = useMemo(() => {
        const maxValue = Math.max(...histogramPoints.map((point) => point.totalMinutes), 0);
        return maxValue > 0 ? maxValue : 1;
    }, [histogramPoints]);

    return (
        <View style={[styles.container, { backgroundColor: colors.iconBadge, borderColor: colors.cardBorder }]}> 
            <View style={styles.headerRow}>
                <Text style={[styles.title, { color: colors.text }]}>Review Horizon Radar</Text>
                <Text style={[styles.subtitle, { color: colors.text }]}>Next 14 days</Text>
            </View>

            <View style={styles.barRow}>
                {histogramPoints.map((point) => {
                    // Convert workload into a 0-1 ratio so bar heights scale consistently.
                    const heightRatio = point.totalMinutes / maxMinutes;
                    const barHeight = Math.max(4, Math.round(heightRatio * 56));

                    return (
                        <View key={point.dateKey} style={styles.barCell}>
                            <View
                                style={[
                                    styles.bar,
                                    {
                                        height: barHeight,
                                        backgroundColor: point.totalMinutes > 0
                                            ? colors.charcoal
                                            : (isDark ? 'rgba(232,226,217,0.2)' : 'rgba(44,62,80,0.16)'),
                                    },
                                ]}
                            />
                            <Text style={[styles.barValue, { color: colors.text }]}>{point.totalMinutes}</Text>
                            <Text style={[styles.barLabel, { color: colors.text }]}>{point.label}</Text>
                        </View>
                    );
                })}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        borderWidth: 1,
        borderRadius: 16,
        paddingHorizontal: 12,
        paddingTop: 10,
        paddingBottom: 8,
        marginBottom: 12,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 10,
    },
    title: {
        fontSize: 14,
        fontFamily: 'PlayfairDisplay_400Regular_Italic',
    },
    subtitle: {
        fontSize: 11,
        fontFamily: 'Lato_400Regular',
        opacity: 0.7,
    },
    barRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-end',
    },
    barCell: {
        width: '6.7%',
        alignItems: 'center',
    },
    bar: {
        width: 9,
        borderTopLeftRadius: 5,
        borderTopRightRadius: 5,
        borderBottomLeftRadius: 2,
        borderBottomRightRadius: 2,
        marginBottom: 4,
    },
    barValue: {
        fontSize: 9,
        fontFamily: 'Lato_400Regular',
        opacity: 0.85,
        marginBottom: 1,
    },
    barLabel: {
        fontSize: 8,
        fontFamily: 'Lato_400Regular',
        opacity: 0.65,
    },
});
