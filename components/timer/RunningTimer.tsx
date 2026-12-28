import { StyleSheet, Text, View } from 'react-native';
import { FontAwesome, MaterialCommunityIcons } from '@expo/vector-icons';
import { OrganicCard, organicTheme } from '../OrganicCard';
import { useTheme } from '../ThemeContext';
import { Button } from '../ui/Button';
import {
  isLongBreak,
  isPaused,
  isWaiting,
  UNTIL_LONG_BREAK,
  type Timer,
} from './clock';
import { nameOf } from './describe';
import { HoldButton } from './HoldButton';
import { TimeLeft } from './TimeLeft';

/** The timer while it runs, with everything that can be done to it. */
export function RunningTimer({
  timer,
  onPause,
  onNext,
  onEnd,
  isTogether,
}: {
  timer: Timer;
  onPause: () => void;
  /** Begins the next phase, or skips a break. */
  onNext: () => void;
  onEnd: () => void;
  isTogether: boolean;
}) {
  const { colors, isDark } = useTheme();
  const isFocus = timer.phase === 'focus';
  const onButton = isDark ? colors.text : organicTheme.bone;
  const isStill = isPaused(timer);

  return (
    <>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.cardBorder },
        ]}
      >
        <View
          style={[
            styles.badge,
            { backgroundColor: isFocus ? colors.beige : colors.green },
          ]}
        >
          <MaterialCommunityIcons
            name={isFocus ? 'clock-check' : 'coffee'}
            size={18}
            color={colors.text}
          />
          <Text
            accessibilityLiveRegion="polite"
            style={[styles.badgeText, { color: colors.text }]}
          >
            {nameOf(timer)}
          </Text>
        </View>
        <TimeLeft timer={timer} />
        {!isLongBreak(timer) && <UntilLongBreak points={timer.points} />}
      </View>

      {isWaiting(timer) && (
        <OrganicCard
          title={isFocus ? 'Take a break' : 'Start a session'}
          color={colors.green}
          height={56}
          borderRadius={20}
          fontSize={17}
          showArrow={false}
          onPress={onNext}
        />
      )}
      <View style={styles.buttons}>
        {!isWaiting(timer) && (
          <View style={styles.half}>
            <OrganicCard
              title={isStill ? 'Resume' : 'Pause'}
              color={isDark ? '#4A5568' : organicTheme.charcoal}
              textColor={onButton}
              height={56}
              borderRadius={20}
              fontSize={17}
              showArrow={false}
              onPress={onPause}
              icon={
                <FontAwesome
                  name={isStill ? 'play' : 'pause'}
                  size={16}
                  color={onButton}
                />
              }
            />
          </View>
        )}
        <HoldButton
          onEnd={onEnd}
          question={
            isTogether
              ? 'It ends for both of you.'
              : isFocus && !isWaiting(timer)
                ? 'Only sessions that you finish are added to your hours.'
                : 'Your finished sessions stay in your profile.'
          }
        />
      </View>
      {!isFocus && !isWaiting(timer) && !isTogether && (
        <Button kind="link" title="Skip the break" onPress={onNext} />
      )}
    </>
  );
}

/** One dot for 25 minutes, two for 50. After four comes the long break. */
function UntilLongBreak({ points }: { points: number }) {
  const { colors } = useTheme();
  return (
    <View
      style={styles.dots}
      accessible
      accessibilityLabel={`${points} of ${UNTIL_LONG_BREAK} until the long break`}
    >
      {Array.from({ length: UNTIL_LONG_BREAK }, (_, place) => (
        <View
          key={place}
          style={[
            styles.dot,
            { borderColor: colors.charcoal },
            place < points && { backgroundColor: colors.charcoal },
          ]}
        />
      ))}
      <Text style={[styles.dotsText, { color: colors.textSecondary }]}>
        until the long break
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingVertical: 18,
    alignItems: 'center',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 50,
  },
  badgeText: { fontFamily: 'Lato_400Regular', fontSize: 15, lineHeight: 20 },
  dots: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    marginTop: 16,
  },
  dot: { width: 11, height: 11, borderRadius: 6, borderWidth: 1.5 },
  dotsText: {
    fontFamily: 'Lato_400Regular',
    fontSize: 14,
    lineHeight: 19,
    marginLeft: 3,
  },
  buttons: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
});
