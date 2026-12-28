import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  cancelAnimation,
  Easing,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useTheme } from '../ThemeContext';
import { Confirm } from '../ui/Confirm';

const HOLD_MS = 1200;

/**
 * Ends the session after holding it for a moment, so that it does not happen by
 * accident. A tap asks first, which also works with a screen reader.
 */
export function HoldButton({
  onEnd,
  question,
}: {
  onEnd: () => void;
  question: string;
}) {
  const { colors, isDark } = useTheme();
  const [isHeld, setIsHeld] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  const filled = useSharedValue(0);
  const fill = useAnimatedStyle(() => ({
    transform: [{ scaleX: filled.value }],
  }));

  const finish = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {},
    );
    onEnd();
  };
  const hold = () => {
    setIsHeld(true);
    filled.set(
      withTiming(
        1,
        // It shows how long to hold, so it also moves with less motion.
        {
          duration: HOLD_MS,
          easing: Easing.linear,
          reduceMotion: ReduceMotion.Never,
        },
        (isDone) => {
          'worklet';
          if (isDone) scheduleOnRN(finish);
        },
      ),
    );
  };
  const letGo = () => {
    setIsHeld(false);
    cancelAnimation(filled);
    filled.set(withTiming(0, { duration: 150 }));
  };
  return (
    <>
      <Pressable
        onPressIn={hold}
        onPressOut={letGo}
        onPress={() => setIsAsking(true)}
        // Longer than the hold itself: after that it is no tap any more.
        delayLongPress={350}
        onLongPress={() => {}}
        accessibilityRole="button"
        accessibilityLabel="End session"
        style={[
          styles.button,
          {
            backgroundColor: isDark ? '#343A42' : '#FBFAF6',
            borderColor: colors.fieldBorder,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.fill,
            { backgroundColor: isDark ? '#7A4038' : '#E3B4AC' },
            fill,
          ]}
        />
        <View style={styles.text}>
          <Text style={[styles.title, { color: colors.text }]}>
            {isHeld ? 'Keep holding' : 'Hold to end'}
          </Text>
        </View>
      </Pressable>
      <Confirm
        isOpen={isAsking}
        title="End the session?"
        text={question}
        yes="End it"
        no="Keep going"
        onYes={onEnd}
        onClose={() => setIsAsking(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  button: {
    flex: 1,
    minHeight: 56,
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
    justifyContent: 'center',
  },
  fill: { ...StyleSheet.absoluteFill, transformOrigin: 'left' },
  text: { paddingHorizontal: 12, paddingVertical: 10 },
  title: {
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    fontSize: 17,
    includeFontPadding: false,
    textAlign: 'center',
  },
});
