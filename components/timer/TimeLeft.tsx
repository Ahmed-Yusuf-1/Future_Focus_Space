import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../ThemeContext';
import type { Timer } from './clock';
import { minutesOf } from './clock';
import { useSecondsLeft } from './timer';

/** The most the numbers grow with the text size, so that they fit. */
const SCALE = 1.25;

const inWords = (count: number, unit: string) =>
  `${count} ${unit}${count === 1 ? '' : 's'}`;

/** The time that is left, in numbers and as a line that empties. */
export function TimeLeft({ timer }: { timer: Timer }) {
  const { colors } = useTheme();
  const seconds = useSecondsLeft();
  const share = Math.min(1, seconds / (minutesOf(timer) * 60));
  return (
    <>
      <Clock seconds={seconds} />
      <View style={[styles.line, { backgroundColor: colors.progressBg }]}>
        <View
          style={[
            styles.rest,
            {
              backgroundColor: colors.charcoal,
              transform: [{ scaleX: share }],
            },
          ]}
        />
      </View>
    </>
  );
}

export function Clock({ seconds }: { seconds: number }) {
  const { colors } = useTheme();
  const minutes = Math.floor(seconds / 60);
  const rest = seconds % 60;
  const text = `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
  const color = { color: colors.text };
  return (
    <View
      accessible
      accessibilityRole="timer"
      accessibilityLabel={`${inWords(minutes, 'minute')} ${inWords(rest, 'second')} left`}
      style={styles.clock}
    >
      {[...text].map((sign, place) =>
        sign === ':' ? (
          <Text
            key={place}
            maxFontSizeMultiplier={SCALE}
            style={[styles.sign, color]}
          >
            :
          </Text>
        ) : (
          // Every number gets the room of a zero, so that nothing jumps.
          <View key={place}>
            <Text
              maxFontSizeMultiplier={SCALE}
              style={[styles.sign, styles.room]}
            >
              0
            </Text>
            <Text
              maxFontSizeMultiplier={SCALE}
              style={[styles.sign, styles.drawn, color]}
            >
              {sign}
            </Text>
          </View>
        ),
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  clock: { flexDirection: 'row', alignSelf: 'center' },
  sign: {
    fontFamily: 'PlayfairDisplay_400Regular',
    fontSize: 76,
    lineHeight: 96,
    fontVariant: ['lining-nums'],
  },
  room: { opacity: 0 },
  drawn: { position: 'absolute', left: -10, right: -10, textAlign: 'center' },
  line: {
    alignSelf: 'stretch',
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
    marginHorizontal: 8,
  },
  rest: { flex: 1, borderRadius: 3, transformOrigin: 'left' },
});
