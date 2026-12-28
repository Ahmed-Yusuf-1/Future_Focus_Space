import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../ThemeContext';
import { Appear } from '../ui/Appear';
import {
  dayName,
  fullDayName,
  levelOf,
  minutesInWords,
  monthName,
  monthOf,
  moveMonth,
  weeksOf,
} from './days';

const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const SHADES = {
  light: ['transparent', '#E1F1E3', '#C1E2C4', '#8BCB93', '#2E7D32'],
  dark: ['transparent', '#22352A', '#2D5C3D', '#4BA86C', '#7FE3A0'],
};
const ON_DARKEST = { light: '#FFFFFF', dark: '#102218' };

type Props = {
  month: string;
  today: string;
  selected: string;
  /** Minutes somebody studied, for each day. */
  studied: (dateKey: string) => number;
  /** How many things are planned on a day. */
  planned: (dateKey: string) => number;
  onMonth: (month: string) => void;
  onSelect: (dateKey: string) => void;
};

/** A month. Shades show how long somebody studied, dots what is planned. */
export function MonthCard({
  month,
  today,
  selected,
  studied,
  planned,
  onMonth,
  onSelect,
}: Props) {
  const { colors, isDark } = useTheme();
  const isElsewhere = month !== monthOf(today) || selected !== today;
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.cardBorder },
      ]}
    >
      <View style={styles.header}>
        <Arrow to="previous" onPress={() => onMonth(moveMonth(month, -1))} />
        <Text
          accessibilityRole="header"
          accessibilityLiveRegion="polite"
          maxFontSizeMultiplier={1.6}
          style={[styles.month, { color: colors.text }]}
        >
          {monthName(month)}
        </Text>
        <Arrow to="next" onPress={() => onMonth(moveMonth(month, 1))} />
      </View>

      <View
        style={styles.week}
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
      >
        {WEEK.map((name) => (
          <Text
            key={name}
            maxFontSizeMultiplier={1.2}
            style={[styles.weekday, { color: colors.textSecondary }]}
          >
            {name}
          </Text>
        ))}
      </View>
      <Appear key={month}>
        {weeksOf(month).map((week, row) => (
          <View key={row} style={styles.week}>
            {week.map((dateKey, column) =>
              dateKey ? (
                <Day
                  key={dateKey}
                  dateKey={dateKey}
                  today={today}
                  isSelected={dateKey === selected}
                  minutes={studied(dateKey)}
                  plans={planned(dateKey)}
                  onPress={() => onSelect(dateKey)}
                />
              ) : (
                <View key={column} style={styles.cell} />
              ),
            )}
          </View>
        ))}
      </Appear>

      <View style={styles.legend}>
        <View
          accessible
          accessibilityLabel="The darker a day, the longer you studied"
          style={styles.legendPart}
        >
          {SHADES[isDark ? 'dark' : 'light'].slice(1).map((shade) => (
            <View
              key={shade}
              style={[styles.sample, { backgroundColor: shade }]}
            />
          ))}
          <Text style={[styles.legendText, { color: colors.textSecondary }]}>
            Time studied
          </Text>
        </View>
        <View style={styles.legendPart}>
          <View style={[styles.dot, { backgroundColor: colors.charcoal }]} />
          <Text style={[styles.legendText, { color: colors.textSecondary }]}>
            Planned
          </Text>
        </View>
        {isElsewhere && (
          <Pressable
            onPress={() => onSelect(today)}
            accessibilityRole="button"
            accessibilityLabel="Back to today"
            hitSlop={12}
            style={({ pressed }) => [
              styles.today,
              { borderColor: colors.fieldBorder },
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.legendText, { color: colors.text }]}>
              Today
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

function Day({
  dateKey,
  today,
  isSelected,
  minutes,
  plans,
  onPress,
}: {
  dateKey: string;
  today: string;
  isSelected: boolean;
  minutes: number;
  plans: number;
  onPress: () => void;
}) {
  const { colors, isDark } = useTheme();
  const theme = isDark ? 'dark' : 'light';
  const level = levelOf(minutes);
  const isToday = dateKey === today;
  const color = isSelected
    ? colors.gradientStart
    : level === 4 || (level === 3 && isDark)
      ? ON_DARKEST[theme]
      : colors.text;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[
        isToday ? `Today, ${fullDayName(dateKey)}` : dayName(dateKey, today),
        minutes >= 1 && `${minutesInWords(minutes)} studied`,
        plans > 0 && `${plans} planned`,
      ]
        .filter(Boolean)
        .join('. ')}
      accessibilityState={{ selected: isSelected }}
      style={({ pressed }) => [styles.cell, pressed && styles.pressed]}
    >
      {/* Today has a ring around it, whatever else it has. */}
      <View
        style={[
          styles.ring,
          { borderColor: isToday ? colors.charcoal : 'transparent' },
        ]}
      >
        <View
          // Android forgets the round corners when a clear one gets a colour.
          key={isSelected ? 'selected' : level}
          style={[
            styles.day,
            {
              backgroundColor: isSelected
                ? colors.charcoal
                : SHADES[theme][level],
            },
          ]}
        >
          <Text maxFontSizeMultiplier={1.4} style={[styles.number, { color }]}>
            {Number(dateKey.slice(8))}
          </Text>
        </View>
      </View>
      <View style={styles.dots}>
        {[1, 2, 3].slice(0, plans).map((dot) => (
          <View
            key={dot}
            style={[styles.dot, { backgroundColor: colors.charcoal }]}
          />
        ))}
      </View>
    </Pressable>
  );
}

function Arrow({
  to,
  onPress,
}: {
  to: 'previous' | 'next';
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={to === 'next' ? 'Next month' : 'Previous month'}
      style={({ pressed }) => [
        styles.arrow,
        { backgroundColor: colors.iconBadge },
        pressed && styles.pressed,
      ]}
    >
      <Feather
        name={to === 'next' ? 'chevron-right' : 'chevron-left'}
        size={22}
        color={colors.text}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    marginTop: 20,
    borderWidth: 1,
    borderRadius: 24,
    paddingHorizontal: 10,
    paddingVertical: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  month: {
    flex: 1,
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    fontSize: 21,
    includeFontPadding: false,
    fontVariant: ['lining-nums'],
    textAlign: 'center',
  },
  arrow: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.6 },
  week: { flexDirection: 'row' },
  weekday: {
    flex: 1,
    fontFamily: 'Lato_400Regular',
    fontSize: 13,
    lineHeight: 20,
    textAlign: 'center',
  },
  cell: { flex: 1, minHeight: 52, alignItems: 'center', paddingTop: 2 },
  ring: { borderWidth: 1.5, borderRadius: 21, padding: 2 },
  day: {
    width: 35,
    height: 35,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  number: { fontFamily: 'Lato_400Regular', fontSize: 16, lineHeight: 21 },
  dots: { height: 7, flexDirection: 'row', alignItems: 'center', gap: 3 },
  dot: { width: 5, height: 5, borderRadius: 3 },
  legend: {
    minHeight: 32,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: 16,
    rowGap: 6,
    paddingHorizontal: 8,
    marginTop: 6,
  },
  legendPart: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendText: { fontFamily: 'Lato_400Regular', fontSize: 14, lineHeight: 19 },
  sample: { width: 12, height: 12, borderRadius: 4 },
  today: {
    marginLeft: 'auto',
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 5,
  },
});
