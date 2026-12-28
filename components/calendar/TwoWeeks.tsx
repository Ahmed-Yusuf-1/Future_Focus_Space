import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../ThemeContext';
import { addDays } from '../data/dates';
import { dateOf, dayName, minutesInWords } from './days';

const HIGHEST = 56;

/** How much is planned on each of the next 14 days. */
export function TwoWeeks({
  today,
  minutesOn,
  onSelect,
}: {
  today: string;
  minutesOn: (dateKey: string) => number;
  onSelect: (dateKey: string) => void;
}) {
  const { colors } = useTheme();
  const days = Array.from({ length: 14 }, (_, at) => addDays(today, at)).map(
    (dateKey) => ({ dateKey, minutes: minutesOn(dateKey) }),
  );
  const most = Math.max(...days.map((day) => day.minutes), 1);
  const all = days.reduce((sum, day) => sum + day.minutes, 0);
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.cardBorder },
      ]}
    >
      <Text style={[styles.text, { color: colors.text }]}>
        {all === 0 ? 'Nothing planned yet.' : `${minutesInWords(all)} planned.`}
      </Text>
      <View style={styles.days}>
        {days.map(({ dateKey, minutes }) => (
          <Pressable
            key={dateKey}
            onPress={() => onSelect(dateKey)}
            accessibilityRole="button"
            accessibilityLabel={`${dayName(dateKey, today)}. ${minutes ? `${minutesInWords(minutes)} planned` : 'Nothing planned'}`}
            style={({ pressed }) => [styles.day, pressed && styles.pressed]}
          >
            <View
              style={[
                styles.bar,
                {
                  height: Math.max(4, (minutes / most) * HIGHEST),
                  backgroundColor: minutes
                    ? colors.charcoal
                    : colors.progressBg,
                },
              ]}
            />
            <Text
              maxFontSizeMultiplier={1.2}
              style={[styles.letter, { color: colors.textSecondary }]}
            >
              {dateOf(dateKey)
                .toLocaleDateString('en-US', { weekday: 'short' })
                .slice(0, 1)}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 10 },
  text: { fontFamily: 'Lato_400Regular', fontSize: 16, lineHeight: 22 },
  days: { flexDirection: 'row', alignItems: 'flex-end' },
  day: {
    flex: 1,
    minHeight: HIGHEST + 24,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
  },
  pressed: { opacity: 0.6 },
  bar: { width: 10, borderRadius: 4 },
  letter: { fontFamily: 'Lato_400Regular', fontSize: 14, lineHeight: 19 },
});
