import { useEffect, useState } from 'react';
import {
  AppState,
  StyleSheet,
  Text,
  View,
  type LayoutChangeEvent,
} from 'react-native';
import { useIsFocused } from 'expo-router/react-navigation';
import Animated, {
  cancelAnimation,
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useStillness } from '../ui/useStillness';

const REST_MS = 2600;
const CHANGE_MS = 900;
/** The largest the title gets with the text size of the phone. */
export const HERO_SCALE = 1.4;

/**
 * "flow" that turns into "grow" and back. It only moves while somebody can see
 * it, and not at all for people who asked for less motion.
 */
export function ChangingWord({ color }: { color: string }) {
  const isFocused = useIsFocused();
  const isInFront = useIsInFront();
  const isMoving = !useStillness() && isFocused && isInFront;
  /** 0 is "flow", 1 is "grow" and 2 is "flow" again. */
  const turn = useSharedValue(0);
  const flowWidth = useSharedValue(0);
  const growWidth = useSharedValue(0);

  useEffect(() => {
    if (!isMoving) return;
    const change = { duration: CHANGE_MS, easing: Easing.linear };
    turn.value = withRepeat(
      withSequence(
        withDelay(REST_MS, withTiming(1, change)),
        withDelay(REST_MS, withTiming(2, change)),
      ),
      -1,
    );
    return () => {
      cancelAnimation(turn);
      turn.value = 0;
    };
  }, [isMoving, turn]);

  const rest = useAnimatedStyle(() => {
    const shorter = flowWidth.value - growWidth.value;
    return {
      transform: [
        {
          translateX: interpolate(
            turn.value,
            [0, 0.3, 0.7, 1.3, 1.7, 2],
            [shorter, shorter, 0, 0, shorter, shorter],
          ),
        },
      ],
    };
  });

  const letter = (text: string, place: number, isGrow: boolean) => (
    <Letter
      key={text}
      text={text}
      place={place}
      isGrow={isGrow}
      turn={turn}
      color={color}
    />
  );

  return (
    <View style={styles.word}>
      <View
        style={styles.flow}
        onLayout={(event: LayoutChangeEvent) =>
          flowWidth.set(event.nativeEvent.layout.width)
        }
      >
        {letter('f', 0, false)}
        {letter('l', 1, false)}
      </View>
      {/* The wider of the two makes the room. */}
      <View
        style={styles.grow}
        onLayout={(event: LayoutChangeEvent) =>
          growWidth.set(event.nativeEvent.layout.width)
        }
      >
        {letter('g', 0, true)}
        {letter('r', 1, true)}
      </View>
      <Animated.Text
        style={[styles.letter, { color }, rest]}
        maxFontSizeMultiplier={HERO_SCALE}
      >
        ow
      </Animated.Text>
    </View>
  );
}

/** One letter leaves downwards, the next one comes in from above. */
function Letter({
  text,
  place,
  isGrow,
  turn,
  color,
}: {
  text: string;
  place: number;
  isGrow: boolean;
  turn: SharedValue<number>;
  color: string;
}) {
  const style = useAnimatedStyle(() => {
    // Both words do the same, one half turn apart.
    const now = isGrow ? turn.value : (turn.value + 1) % 2;
    const wait = place * 0.14;
    // Here at 1. Comes in on the way there, leaves on the way to 2.
    const height = interpolate(
      now,
      [0.42 + wait, 0.86 + wait, 1 + wait, 1.4 + wait],
      [-16, 0, 0, 12],
      Extrapolation.CLAMP,
    );
    const opacity = interpolate(
      now,
      [0.42 + wait, 0.8 + wait, 1 + wait, 1.36 + wait],
      [0, 1, 1, 0],
      Extrapolation.CLAMP,
    );
    return { opacity, transform: [{ translateY: height }] };
  });
  return (
    <View>
      {/* Makes the room the letter takes in the word. */}
      <Text
        style={[styles.letter, styles.hidden]}
        maxFontSizeMultiplier={HERO_SCALE}
      >
        {text}
      </Text>
      <Animated.Text
        style={[styles.letter, styles.drawn, { color }, style]}
        maxFontSizeMultiplier={HERO_SCALE}
      >
        {text}
      </Animated.Text>
    </View>
  );
}

function useIsInFront() {
  const [isInFront, setIsInFront] = useState(
    () => AppState.currentState !== 'background',
  );
  useEffect(() => {
    const change = AppState.addEventListener('change', (state) =>
      setIsInFront(state === 'active'),
    );
    return () => change.remove();
  }, []);
  return isInFront;
}

const styles = StyleSheet.create({
  word: { flexDirection: 'row' },
  flow: { position: 'absolute', left: 0, top: 0, flexDirection: 'row' },
  grow: { flexDirection: 'row' },
  letter: {
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    fontSize: 40,
    lineHeight: 52,
  },
  hidden: { opacity: 0 },
  // Android cuts off what an italic letter draws outside of its own box, so it
  // gets a wide one.
  drawn: { position: 'absolute', left: -30, right: -30, textAlign: 'center' },
});
