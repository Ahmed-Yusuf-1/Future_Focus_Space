import { useEffect } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { useTheme } from '../ThemeContext';
import { FocusRings, sendRipple } from './FocusRings';

const NAME_FONT = 'bungee.shade-regular';

type Props = {
  /** Smaller, to leave room for a form while typing. */
  isCompact?: boolean;
  isActive?: boolean;
  /** Share of the normal size. */
  scale?: number;
};

/** The name of the app in front of its moving rings. */
export function Logo({ isCompact = false, isActive = true, scale = 1 }: Props) {
  const { width, height } = useWindowDimensions();
  const { colors } = useTheme();
  const hold = useSharedValue(0);
  const touches = useSharedValue(1);
  const compact = useSharedValue(isCompact ? 1 : 0);

  // Follows the width on phones and stays a sensible size on tablets.
  const font = Math.min(width * 0.158, height * 0.07, 92) * scale;
  // Wide enough that the gathered circle frames the name.
  const rings = font * 4.75;
  const tall = font * 5.1;
  const short = font * 1.7;

  useEffect(() => {
    compact.value = withTiming(isCompact ? 1 : 0, {
      duration: 260,
      easing: Easing.out(Easing.cubic),
    });
  }, [compact, isCompact]);

  const space = useAnimatedStyle(() => ({
    height: tall + (short - tall) * compact.value,
  }));
  const mark = useAnimatedStyle(() => ({
    transform: [
      { scale: (1 - compact.value * 0.42) * (1 - hold.value * 0.05) },
    ],
  }));

  const gather = () => {
    hold.value = withTiming(1, {
      duration: 260,
      easing: Easing.out(Easing.cubic),
    });
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  };
  const bloom = () => {
    // Overshoots a little, so the rings open wide before they settle.
    hold.value = withSpring(0, { damping: 7, stiffness: 70, mass: 0.9 });
    sendRipple(touches);
    void Haptics.selectionAsync().catch(() => {});
  };

  return (
    <Animated.View style={[styles.space, space]}>
      <Animated.View style={[styles.space, mark]}>
        <View style={styles.rings} pointerEvents="none">
          <FocusRings
            size={rings}
            isActive={isActive}
            hold={hold}
            touches={touches}
          />
        </View>
        <Pressable
          onPressIn={gather}
          onPressOut={bloom}
          // The touch is only decoration, so a keyboard or screen reader does
          // not stop here. The name itself is still read out below.
          accessible={false}
          focusable={false}
          hitSlop={16}
        >
          {/* A picture of a name, so it keeps its size when text is enlarged. */}
          {['Focus', 'Space'].map((word, line) => (
            <Text
              key={word}
              allowFontScaling={false}
              accessibilityLabel={line === 0 ? 'Focus Space' : undefined}
              importantForAccessibility={line === 0 ? 'yes' : 'no'}
              accessibilityElementsHidden={line > 0}
              style={[
                styles.name,
                {
                  color: colors.charcoal,
                  fontSize: font,
                  lineHeight: font * 0.95,
                  marginLeft: line * font * 0.6,
                },
              ]}
            >
              {word}
            </Text>
          ))}
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  space: { alignItems: 'center', justifyContent: 'center' },
  rings: { position: 'absolute' },
  name: { fontFamily: NAME_FONT, includeFontPadding: false },
});
