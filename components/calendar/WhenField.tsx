import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import DateTimePicker, {
  DateTimePickerAndroid,
} from '@react-native-community/datetimepicker';
import { useTheme } from '../ThemeContext';
import { usesHalfDays } from './days';

/** Picks a day or a time with what the phone has for it. */
export function WhenField({
  label,
  mode,
  value,
  text,
  earliest,
  isWrong = false,
  onChange,
}: {
  label: string;
  mode: 'date' | 'time';
  value: Date;
  /** The value in words. */
  text: string;
  earliest?: Date;
  isWrong?: boolean;
  onChange: (value: Date) => void;
}) {
  const { colors, isDark } = useTheme();
  const title = (
    <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
  );
  if (Platform.OS === 'ios')
    return (
      <View style={styles.field}>
        {title}
        <DateTimePicker
          value={value}
          mode={mode}
          display="compact"
          minimumDate={earliest}
          themeVariant={isDark ? 'dark' : 'light'}
          accessibilityLabel={label}
          onValueChange={(_event, picked) => onChange(picked)}
          style={styles.picker}
        />
      </View>
    );
  return (
    <View style={styles.field}>
      {title}
      <Pressable
        onPress={() =>
          DateTimePickerAndroid.open({
            value,
            mode,
            minimumDate: earliest,
            is24Hour: !usesHalfDays(),
            onValueChange: (_event, picked) => onChange(picked),
          })
        }
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${text}`}
        style={({ pressed }) => [
          styles.button,
          {
            backgroundColor: colors.card,
            borderColor: isWrong ? colors.errorText : colors.fieldBorder,
          },
          pressed && styles.pressed,
        ]}
      >
        <Text style={[styles.value, { color: colors.text }]}>{text}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { flexGrow: 1, flexBasis: 130, gap: 6 },
  label: { fontFamily: 'Lato_400Regular', fontSize: 15, lineHeight: 20 },
  picker: { alignSelf: 'flex-start' },
  button: {
    // As high as the other one, when that has two lines.
    flexGrow: 1,
    minHeight: 52,
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 8,
    justifyContent: 'center',
  },
  pressed: { opacity: 0.6 },
  value: { fontFamily: 'Lato_400Regular', fontSize: 16, lineHeight: 22 },
});
