import { useEffect, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

/**
 * Lets something new fade in. Use this and not `entering` of Reanimated: with
 * animations turned off on the phone, that leaves things invisible.
 */
export function Appear({
  children,
  duration = 220,
  isGrowing = false,
  style,
}: {
  children: ReactNode;
  duration?: number;
  isGrowing?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const share = useSharedValue(0);
  useEffect(() => {
    // Without animations this is there at once.
    share.set(withTiming(1, { duration }));
  }, [share, duration]);
  const look = useAnimatedStyle(() => ({
    opacity: share.get(),
    transform: [{ scale: isGrowing ? 0.6 + 0.4 * share.get() : 1 }],
  }));
  return <Animated.View style={[style, look]}>{children}</Animated.View>;
}
