import { useEffect, useMemo, useState } from 'react';
import {
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import type { Card } from '../data/decks';
import { Rating } from '../fsrsService';
import { useTheme } from '../ThemeContext';

/** Closed while a card leaves, so that a second tap does not count for the next. */
function createGate() {
  let isClosed = false;
  return {
    isClosed: () => isClosed,
    close: () => void (isClosed = true),
    open: () => void (isClosed = false),
  };
}

/** How a card comes to the table and leaves it again. */
export function useCardMoves(step: number, onSwiped: (() => void) | null) {
  const { width } = useWindowDimensions();
  const x = useSharedValue(0);
  const shown = useSharedValue(0);
  const [gate] = useState(createGate);

  // The next card has been drawn, so it can come in.
  useEffect(() => {
    gate.open();
    x.set(0);
    shown.set(0);
    shown.set(withTiming(1, { duration: 200 }));
  }, [step, gate, x, shown]);

  const { leave, swipe } = useMemo(() => {
    const goAway = (to: 1 | -1, then: () => void) => {
      if (gate.isClosed()) return;
      gate.close();
      x.set(
        withTiming(
          to * width * 1.1,
          { duration: 170, easing: Easing.in(Easing.quad) },
          () => {
            'worklet';
            scheduleOnRN(then);
          },
        ),
      );
    };
    const comeBack = () => {
      if (!gate.isClosed())
        x.set(withSpring(0, { damping: 18, stiffness: 200 }));
    };
    return {
      leave: goAway,
      swipe: PanResponder.create({
        onMoveShouldSetPanResponder: (_event, move) =>
          Math.abs(move.dx) > 10 &&
          Math.abs(move.dx) > 2 * Math.abs(move.dy) &&
          !gate.isClosed(),
        onPanResponderMove: (_event, move) => x.set(move.dx),
        onPanResponderRelease: (_event, move) => {
          const isFar =
            Math.abs(move.dx) > width / 4 || Math.abs(move.vx) > 0.4;
          if (isFar && onSwiped) goAway(move.dx > 0 ? 1 : -1, onSwiped);
          else comeBack();
        },
        onPanResponderTerminate: comeBack,
      }),
    };
  }, [width, gate, x, onSwiped]);

  const style = useAnimatedStyle(() => ({
    opacity: shown.value,
    transform: [
      { translateX: x.value },
      { rotate: `${(x.value / width) * 8}deg` },
      { scale: 0.96 + 0.04 * shown.value },
    ],
  }));
  return { leave, style, handlers: swipe.panHandlers };
}

/** A card that turns around to show its answer. */
export function Flashcard({
  card,
  isOpen,
  onOpen,
}: {
  card: Card;
  isOpen: boolean;
  onOpen: () => void;
}) {
  const { colors } = useTheme();
  const [side, setSide] = useState<'front' | 'back'>('front');
  const turn = useSharedValue(0);

  // Half a turn, then the other side is drawn, then the other half.
  useEffect(() => {
    if (!isOpen) return;
    const showBack = () => setSide('back');
    turn.set(
      withTiming(
        90,
        { duration: 140, easing: Easing.in(Easing.quad) },
        (isDone) => {
          'worklet';
          if (isDone) scheduleOnRN(showBack);
        },
      ),
    );
  }, [isOpen, turn]);
  useEffect(() => {
    if (side === 'front') return;
    turn.set(-90);
    turn.set(withTiming(0, { duration: 200, easing: Easing.out(Easing.quad) }));
  }, [side, turn]);
  const turning = useAnimatedStyle(() => ({
    transform: [{ perspective: 1200 }, { rotateY: `${turn.value}deg` }],
  }));

  const isBack = side === 'back';
  // The colour of the front says how it went the last time.
  const isDarkFace = isBack || card.last_rating === Rating.Again;
  const face = isDarkFace
    ? colors.drawerBg
    : card.last_rating === Rating.Good
      ? colors.blue
      : card.last_rating === Rating.Easy
        ? colors.green
        : colors.beige;
  const text = { color: isDarkFace ? '#F2F0E9' : colors.text };

  return (
    <Animated.View style={turning}>
      <Pressable
        onPress={onOpen}
        disabled={isOpen}
        accessibilityRole={isOpen ? 'text' : 'button'}
        accessibilityLabel={
          isBack
            ? `Answer: ${card.answer}. The question was: ${card.question}`
            : `Question: ${card.question}`
        }
        accessibilityHint={isOpen ? undefined : 'Shows the answer'}
        accessibilityLiveRegion="polite"
        style={[
          styles.card,
          { backgroundColor: face, borderColor: colors.cardBorder },
        ]}
      >
        {isBack && (
          <View style={[styles.above, { borderColor: 'rgba(242,240,233,.3)' }]}>
            <Text style={[styles.small, text]}>{card.question}</Text>
          </View>
        )}
        <Text style={[styles.label, text]}>
          {isBack ? 'Answer' : 'Question'}
        </Text>
        <Text style={[styles.text, text]}>
          {isBack ? card.answer : card.question}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 280,
    borderWidth: 1,
    borderRadius: 24,
    paddingHorizontal: 22,
    paddingVertical: 24,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  above: {
    alignSelf: 'stretch',
    borderBottomWidth: 1,
    paddingBottom: 14,
    marginBottom: 6,
  },
  small: {
    fontFamily: 'Lato_400Regular',
    fontSize: 15,
    lineHeight: 21,
    textAlign: 'center',
    opacity: 0.85,
  },
  label: {
    fontFamily: 'Lato_400Regular',
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    opacity: 0.8,
  },
  text: {
    fontFamily: 'Lato_400Regular',
    fontSize: 21,
    lineHeight: 30,
    textAlign: 'center',
  },
});
