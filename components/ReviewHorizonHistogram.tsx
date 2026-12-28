import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { dateKeyOf } from './data/dates';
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

const HORIZON_DAYS = 14;

const buildHorizonDates = () => {
    const today = new Date();
    const points: { dateKey: string; label: string }[] = [];

    for (let offset = 0; offset < HORIZON_DAYS; offset += 1) {
        const next = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
        points.push({
            dateKey: dateKeyOf(next),
            label: `${next.getMonth() + 1}/${next.getDate()}`,
        });
    }

    return points;
};

/** The planned minutes of the next 14 days. */
export default function ReviewHorizonHistogram({ events }: ReviewHorizonHistogramProps) {
    const { colors, isDark } = useTheme();

    const histogramPoints = useMemo<HistogramPoint[]>(() => {
        const minutes = new Map<string, number>();
        for (const { dateKey, durationMinutes } of events)
            minutes.set(dateKey, (minutes.get(dateKey) ?? 0) + Math.max(0, durationMinutes || 0));
        return buildHorizonDates().map((point) => ({
            ...point,
            totalMinutes: minutes.get(point.dateKey) ?? 0,
        }));
    }, [events]);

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
