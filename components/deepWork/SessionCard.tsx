import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { organicTheme } from '../OrganicCard';
import { useTheme } from '../ThemeContext';
import { isPaused, type Timer } from '../timer/clock';
import { useMinutesLeft } from '../timer/timer';

/** The numbers are large already, so they grow only a little. */
const SCALE = 1.2;

/** The colours of the card for Deep Work on Home, for all of its session. */
export function useDeepLook() {
  const { isDark, colors } = useTheme();
  return {
    back: isDark ? '#4A5568' : organicTheme.charcoal,
    text: isDark ? colors.text : organicTheme.bone,
  };
}

/** One number, what it stands for, and the one thing somebody works on. */
export function SessionCard({
  above,
  minutes,
  below,
  goal,
  children,
}: {
  above: string;
  minutes: number;
  below: string;
  goal: string;
  children?: ReactNode;
}) {
  const { back, text } = useDeepLook();
  const color = { color: text };
  return (
    <View style={[styles.card, { backgroundColor: back }]}>
      <Text accessibilityLiveRegion="polite" style={[styles.small, color]}>
        {above}
      </Text>
      <View
        accessible
        accessibilityLabel={`${minutes} ${below}`}
        style={styles.time}
      >
        <Text maxFontSizeMultiplier={SCALE} style={[styles.minutes, color]}>
          {minutes}
        </Text>
        <Text style={[styles.small, color]}>{below}</Text>
      </View>
      {children}
      {goal !== '' && <Text style={[styles.goal, color]}>{goal}</Text>}
    </View>
  );
}

/**
 * The time that is left, in whole minutes. Seconds would only make people look
 * at the clock.
 */
export function MinutesLeft({ timer, goal }: { timer: Timer; goal: string }) {
  const { text } = useDeepLook();
  const minutes = useMinutesLeft();
  return (
    <SessionCard
      above={isPaused(timer) ? 'Paused' : 'One thing only'}
      minutes={minutes}
      below={minutes === 1 ? 'minute left' : 'minutes left'}
      goal={goal}
    >
      <View style={styles.line}>
        <View style={[styles.whole, { backgroundColor: text }]} />
        <View
          style={[
            styles.rest,
            {
              backgroundColor: text,
              transform: [{ scaleX: minutes / timer.length }],
            },
          ]}
        />
      </View>
    </SessionCard>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 28,
    paddingHorizontal: 22,
    paddingVertical: 26,
    alignItems: 'center',
    gap: 12,
  },
  small: {
    fontFamily: 'Lato_400Regular',
    fontSize: 15,
    lineHeight: 20,
    textAlign: 'center',
  },
  time: { alignItems: 'center' },
  minutes: {
    fontFamily: 'PlayfairDisplay_400Regular',
    fontVariant: ['lining-nums'],
    fontSize: 104,
    includeFontPadding: false,
  },
  goal: {
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    fontSize: 21,
    includeFontPadding: false,
    textAlign: 'center',
  },
  line: {
    alignSelf: 'stretch',
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
    marginVertical: 8,
  },
  whole: { ...StyleSheet.absoluteFill, opacity: 0.25 },
  rest: { flex: 1, borderRadius: 2, transformOrigin: 'left' },
});
