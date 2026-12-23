import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '../ThemeContext';

type Props = {
  title: string;
  onPress: () => void;
  /** `main` once per screen, `plain` for the rest, `link` for small steps. */
  kind?: 'main' | 'plain' | 'link';
  icon?: ReactNode;
  /** Shows a spinner in place and ignores taps. */
  isBusy?: boolean;
  isDisabled?: boolean;
  accessibilityHint?: string;
  style?: ViewStyle;
};

const DEPTH = 4;

/** A button with a little thickness that sinks when it is pressed. */
export function Button({
  title,
  onPress,
  kind = 'main',
  icon,
  isBusy = false,
  isDisabled = false,
  accessibilityHint,
  style,
}: Props) {
  const { isDark } = useTheme();
  const look = (isDark ? DARK : LIGHT)[kind];
  const isOff = isBusy || isDisabled;

  return (
    <Pressable
      onPress={isOff ? undefined : onPress}
      disabled={isOff}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: isOff, busy: isBusy }}
      // Fades the button as a whole instead of layer by layer.
      needsOffscreenAlphaCompositing={isDisabled}
      style={[styles.box, style, isDisabled && styles.off]}
    >
      {({ pressed }) => (
        <>
          {look.side && (
            <View style={[styles.side, { backgroundColor: look.side }]} />
          )}
          <View
            // A new view per kind: Android keeps drawing square corners when a
            // see-through view gets its first colour.
            key={kind}
            style={[
              styles.face,
              { backgroundColor: look.face },
              look.side && {
                transform: [{ translateY: pressed ? DEPTH - 1 : 0 }],
              },
              kind === 'link' && pressed && styles.linkPressed,
            ]}
          >
            {(icon || isBusy) && (
              <View style={styles.icon}>
                {isBusy ? (
                  <ActivityIndicator size="small" color={look.text} />
                ) : (
                  icon
                )}
              </View>
            )}
            <Text
              style={[
                styles.title,
                kind === 'link' && styles.link,
                { color: look.text },
              ]}
            >
              {title}
            </Text>
          </View>
        </>
      )}
    </Pressable>
  );
}

type Look = { face: string; side: string | null; text: string };
const LIGHT: Record<NonNullable<Props['kind']>, Look> = {
  main: { face: '#34495E', side: '#1F2E3D', text: '#F2F0E9' },
  plain: { face: '#FBFAF6', side: '#D3CDBC', text: '#2C3E50' },
  link: { face: 'transparent', side: null, text: '#2C3E50' },
};
const DARK: typeof LIGHT = {
  main: { face: '#E3DBCB', side: '#A2977F', text: '#1A1D21' },
  plain: { face: '#343A42', side: '#111316', text: '#E8E2D9' },
  link: { face: 'transparent', side: null, text: '#E8E2D9' },
};

const styles = StyleSheet.create({
  box: { alignSelf: 'stretch', paddingBottom: DEPTH },
  off: { opacity: 0.55 },
  side: { ...StyleSheet.absoluteFill, top: DEPTH, borderRadius: 26 },
  face: {
    minHeight: 52,
    borderRadius: 26,
    paddingHorizontal: 20,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  icon: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    flexShrink: 1,
    fontFamily: 'Lato_400Regular',
    fontSize: 17,
    lineHeight: 23,
    textAlign: 'center',
  },
  link: { fontSize: 16, textDecorationLine: 'underline' },
  linkPressed: { opacity: 0.5 },
});
