import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../ThemeContext';

/** In place of a list that could not be read, so that nobody thinks it is empty. */
export function CouldNotRead({
  what,
  onRetry,
}: {
  what: string;
  onRetry: () => void;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.cardBorder },
      ]}
    >
      <Text style={[styles.title, { color: colors.text }]}>
        {what} could not be opened
      </Text>
      <Text style={[styles.text, { color: colors.textSecondary }]}>
        Nothing was deleted. If it happens again, restart the app.
      </Text>
      <Pressable
        onPress={onRetry}
        accessibilityRole="button"
        style={[styles.button, { borderColor: colors.cardBorder }]}
      >
        <Text style={[styles.buttonText, { color: colors.text }]}>
          Try again
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 24, padding: 20, gap: 8 },
  title: { fontFamily: 'PlayfairDisplay_400Regular', fontSize: 20 },
  text: { fontFamily: 'Lato_400Regular', fontSize: 14, lineHeight: 20 },
  button: {
    alignSelf: 'flex-start',
    minHeight: 48,
    justifyContent: 'center',
    paddingHorizontal: 20,
    marginTop: 8,
    borderWidth: 1,
    borderRadius: 24,
  },
  buttonText: { fontFamily: 'Lato_400Regular', fontSize: 15 },
});
