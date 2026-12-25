import { Pressable, StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../ThemeContext';
import { useNavigationGuard } from '../useNavigationGuard';

/** Takes the place of the menu for someone who is trying the timer. */
export function AccountNudge() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const goOnce = useNavigationGuard();
  const { colors } = useTheme();

  return (
    <Pressable
      onPress={() => goOnce(() => router.push('/signup'))}
      accessibilityRole="button"
      accessibilityLabel="Create a free account"
      style={({ pressed }) => [
        styles.pill,
        {
          top: insets.top + 8,
          backgroundColor: colors.hamburgerBg,
          borderColor: colors.hamburgerBorder,
        },
        pressed && styles.pressed,
      ]}
    >
      <Text
        style={[styles.text, { color: colors.text }]}
        maxFontSizeMultiplier={1.4}
      >
        Create account
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    position: 'absolute',
    right: 16,
    minHeight: 48,
    paddingHorizontal: 20,
    borderRadius: 24,
    borderWidth: 0.5,
    justifyContent: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  pressed: { opacity: 0.7 },
  text: { fontFamily: 'Lato_400Regular', fontSize: 16 },
});
