import { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useFrameCallback,
  useSharedValue,
  withDelay,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { useTheme } from '../ThemeContext';
import { useStillness } from '../ui/useStillness';

/**
 * The moving lines behind the name.
 *
 * A dozen thin rings lie exactly on top of each other and read as one sharp
 * circle: focus. Then they open into a slowly turning flower: space. Every
 * time they come together, a ripple travels outwards. Holding a finger on the
 * name gathers them, and letting go lets them bloom.
 *
 * Only transforms and opacity change, on the UI thread, so it stays smooth
 * while someone is typing.
 */

const RINGS = 12;
const BREATH_MS = 7600;
const TURN_MS = 64000;
const RIPPLES = 3;
const RIPPLE_MS = 3800;

type Props = {
  /** Diameter of the gathered circle. */
  size: number;
  isActive: boolean;
  /** 0 when left alone, 1 while the name is held. */
  hold: SharedValue<number>;
  /** Goes up by one for every ripple that a touch sends out. */
  touches: SharedValue<number>;
};

/** How far the rings have opened, from 0 (one circle) to 1 (the flower). */
function openness(time: number): number {
  'worklet';
  const phase = (time % BREATH_MS) / BREATH_MS;
  // Rests for a moment as one circle, then breathes out and in again.
  const wave = 0.5 - 0.5 * Math.cos(2 * Math.PI * phase);
  return wave * wave * (3 - 2 * wave);
}

export function FocusRings({ size, isActive, hold, touches }: Props) {
  const { colors, isDark } = useTheme();
  const isStill = useStillness();
  // Starts as the gathered circle, the shape that the splash leaves behind.
  const time = useSharedValue(0);
  const presence = useSharedValue(0);

  const clock = useFrameCallback(({ timeSincePreviousFrame }) => {
    // A long pause must continue where it stopped instead of jumping.
    time.value += Math.min(timeSincePreviousFrame ?? 0, 64);
  }, false);

  useEffect(() => {
    clock.setActive(isActive && !isStill);
    return () => clock.setActive(false);
  }, [clock, isActive, isStill]);

  useEffect(() => {
    presence.value = withTiming(1, {
      duration: 900,
      easing: Easing.out(Easing.cubic),
    });
  }, [presence]);

  const layer = useAnimatedStyle(() => ({ opacity: presence.value }));
  const tints = isDark
    ? ['#C9BDA8', '#9DB6A4', '#8FAFC4']
    : [colors.charcoal, '#6F8F78', '#A98F5E'];

  return (
    <Animated.View
      style={[styles.center, { width: size, height: size }, layer]}
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    >
      {!isStill &&
        Array.from({ length: RIPPLES }, (_, index) => (
          <Ripple
            key={index}
            index={index}
            size={size}
            color={colors.charcoal}
            time={time}
          />
        ))}
      {!isStill && (
        <TouchRipple size={size} color={colors.charcoal} touches={touches} />
      )}
      {Array.from({ length: RINGS }, (_, index) => (
        <Ring
          key={index}
          index={index}
          size={size}
          color={tints[index % tints.length]}
          time={time}
          isStill={isStill}
          hold={hold}
        />
      ))}
    </Animated.View>
  );
}

function Ring({
  index,
  size,
  color,
  time,
  isStill,
  hold,
}: {
  index: number;
  size: number;
  color: string;
  time: SharedValue<number>;
  isStill: boolean;
  hold: SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => {
    // Without motion, the open flower is a good still picture.
    const now = isStill ? BREATH_MS * 0.36 : time.value;
    const open = openness(now) * (1 - hold.value);
    const share = index / RINGS;
    // Neighbours open by slightly different amounts, and that difference
    // travels around, so the flower seems to weave itself.
    const weave = 0.5 + 0.5 * Math.sin(2 * Math.PI * (share * 2 + now / 6000));
    const squeeze = open * (0.3 + 0.24 * weave);
    const spread = open * 0.1 * (1 - weave * 0.5);
    const angle = share * 180 + (now / TURN_MS) * 360;
    return {
      transform: [
        { rotate: `${angle}deg` },
        { scaleX: 1 + spread - hold.value * 0.06 },
        { scaleY: 1 - squeeze - hold.value * 0.06 },
      ],
    };
  });

  return (
    <Animated.View
      style={[
        styles.ring,
        { borderRadius: size / 2, borderColor: color, opacity: 0.36 },
        style,
      ]}
    />
  );
}

function rippleStyle(progress: number) {
  'worklet';
  const eased = 1 - (1 - progress) * (1 - progress);
  // Appears out of the circle and is gone before it reaches the edges.
  const fade = Math.min(1, progress * 6) * (1 - progress) * (1 - progress);
  return { opacity: 0.42 * fade, transform: [{ scale: 0.98 + eased * 1.35 }] };
}

/** Leaves the circle each time the rings meet. */
function Ripple({
  index,
  size,
  color,
  time,
}: {
  index: number;
  size: number;
  color: string;
  time: SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => {
    const since = (time.value - index * 560 + BREATH_MS) % BREATH_MS;
    return rippleStyle(Math.min(1, since / RIPPLE_MS));
  });
  return (
    <Animated.View
      style={[
        styles.ring,
        { borderRadius: size / 2, borderColor: color },
        style,
      ]}
    />
  );
}

/** Answers a touch at once, wherever the breathing happens to be. */
function TouchRipple({
  size,
  color,
  touches,
}: {
  size: number;
  color: string;
  touches: SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => rippleStyle(touches.value));
  return (
    <Animated.View
      style={[
        styles.ring,
        { borderRadius: size / 2, borderColor: color, borderWidth: 1.5 },
        style,
      ]}
    />
  );
}

/** Sends one ripple out from the circle. */
export function sendRipple(touches: SharedValue<number>) {
  cancelAnimation(touches);
  touches.value = 0;
  touches.value = withDelay(
    40,
    withTiming(1, { duration: 1500, easing: Easing.out(Easing.quad) }),
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  ring: { ...StyleSheet.absoluteFill, borderWidth: 1 },
});
