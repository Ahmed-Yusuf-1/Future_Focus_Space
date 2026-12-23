import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../ThemeContext';

/** A short message about the whole page, such as why someone was signed out. */
export function Notice({
  kind,
  children,
}: {
  kind: 'good' | 'bad' | 'calm';
  children: string;
}) {
  const { colors } = useTheme();
  const look = {
    good: {
      back: colors.successBg,
      edge: colors.successBorder,
      text: colors.successText,
    },
    bad: {
      back: colors.errorBg,
      edge: colors.errorBorder,
      text: colors.errorText,
    },
    calm: { back: colors.card, edge: colors.fieldBorder, text: colors.text },
  }[kind];

  return (
    <View
      style={[
        styles.box,
        { backgroundColor: look.back, borderColor: look.edge },
      ]}
      accessibilityLiveRegion="polite"
      accessibilityRole={kind === 'bad' ? 'alert' : undefined}
    >
      <Text style={[styles.text, { color: look.text }]}>{children}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  text: { fontFamily: 'Lato_400Regular', fontSize: 15, lineHeight: 21 },
});
