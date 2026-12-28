import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../ThemeContext';

/** How far somebody is, in words and as a line that fills. */
export function ProgressLine({
  text,
  share,
}: {
  text: string;
  /** From 0 to 1. Without it there are only the words. */
  share?: number;
}) {
  const { colors } = useTheme();
  return (
    <View>
      <Text style={[styles.text, { color: colors.textSecondary }]}>{text}</Text>
      {share !== undefined && (
        <View style={[styles.line, { backgroundColor: colors.progressBg }]}>
          <View
            style={[
              styles.done,
              {
                backgroundColor: colors.charcoal,
                transform: [{ scaleX: share }],
              },
            ]}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  text: {
    fontFamily: 'Lato_400Regular',
    fontSize: 14,
    lineHeight: 19,
    marginBottom: 6,
  },
  line: { height: 6, borderRadius: 3, overflow: 'hidden' },
  done: { flex: 1, borderRadius: 3, transformOrigin: 'left' },
});
