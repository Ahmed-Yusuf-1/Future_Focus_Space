import { Pressable, StyleSheet, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../ThemeContext';

/** One line of a list to tick off. */
export function CheckRow({
  text,
  isDone,
  onPress,
}: {
  text: string;
  isDone: boolean;
  onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityLabel={text}
      accessibilityState={{ checked: isDone }}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <Ionicons
        name={isDone ? 'checkmark-circle' : 'ellipse-outline'}
        size={24}
        color={isDone ? colors.successText : colors.text}
      />
      <Text
        style={[styles.text, { color: colors.text }, isDone && styles.done]}
      >
        {text}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
  },
  pressed: { opacity: 0.6 },
  text: {
    flex: 1,
    fontFamily: 'Lato_400Regular',
    fontSize: 16,
    lineHeight: 23,
  },
  done: { textDecorationLine: 'line-through', opacity: 0.65 },
});
