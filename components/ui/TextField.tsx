import {
  useState,
  type ComponentProps,
  type ComponentRef,
  type ReactNode,
  type Ref,
} from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { useTheme } from '../ThemeContext';

/** What a form keeps to move on to the next field. */
export type FieldRef = ComponentRef<typeof TextInput>;

type Props = Omit<TextInputProps, 'style' | 'placeholderTextColor'> & {
  label: string;
  icon?: ComponentProps<typeof FontAwesome>['name'];
  /** What is wrong, under the field it is about. */
  problem?: string | null;
  /** False when the problem is not about this field, such as no connection. */
  isWrong?: boolean;
  /** Adds a button that shows the text while typing a password. */
  isPassword?: boolean;
  /** Sits on the line below the field, opposite the problem. */
  aside?: ReactNode;
  ref?: Ref<FieldRef>;
};

/**
 * A labelled text field. The line for a problem is always there, so nothing
 * moves when one appears.
 */
export function TextField({
  label,
  icon,
  problem,
  isWrong = !!problem,
  isPassword = false,
  aside,
  ref,
  onFocus,
  onBlur,
  ...input
}: Props) {
  const { colors, isDark } = useTheme();
  const [isFocused, setIsFocused] = useState(false);
  const [isHidden, setIsHidden] = useState(isPassword);
  const border = isWrong
    ? colors.errorText
    : isFocused
      ? colors.charcoal
      : colors.fieldBorder;

  return (
    <View>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
      <View
        style={[
          styles.field,
          {
            borderColor: border,
            backgroundColor: isDark ? '#23272D' : '#FBFAF6',
          },
        ]}
      >
        {icon && (
          <FontAwesome
            name={icon}
            size={16}
            color={colors.text}
            style={styles.icon}
          />
        )}
        <TextInput
          {...input}
          ref={ref}
          secureTextEntry={isHidden}
          placeholderTextColor={colors.placeholder}
          selectionColor={isDark ? '#8FAFC4' : '#6F8F9F'}
          cursorColor={colors.charcoal}
          keyboardAppearance={isDark ? 'dark' : 'light'}
          accessibilityLabel={label}
          accessibilityHint={problem ?? undefined}
          onFocus={(event) => {
            setIsFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setIsFocused(false);
            onBlur?.(event);
          }}
          style={[
            styles.input,
            input.multiline && styles.lines,
            { color: colors.text },
          ]}
        />
        {isPassword && (
          <Pressable
            onPress={() => setIsHidden((hidden) => !hidden)}
            accessibilityRole="button"
            accessibilityLabel={isHidden ? 'Show password' : 'Hide password'}
            style={({ pressed }) => [styles.toggle, pressed && styles.pressed]}
          >
            <FontAwesome
              name={isHidden ? 'eye' : 'eye-slash'}
              size={18}
              color={colors.text}
            />
          </Pressable>
        )}
      </View>
      <View style={[styles.below, aside ? styles.belowTall : null]}>
        <Text
          style={[styles.problem, { color: colors.errorText }]}
          accessibilityLiveRegion="polite"
          accessibilityRole={problem ? 'alert' : undefined}
        >
          {problem ?? ''}
        </Text>
        {aside}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    fontFamily: 'Lato_400Regular',
    fontSize: 15,
    lineHeight: 20,
    marginBottom: 6,
  },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    borderWidth: 1.5,
    borderRadius: 16,
    paddingLeft: 16,
  },
  icon: { width: 18, marginRight: 10, textAlign: 'center' },
  input: {
    flex: 1,
    alignSelf: 'stretch',
    minHeight: 49,
    fontFamily: 'Lato_400Regular',
    fontSize: 16,
    paddingVertical: 8,
    paddingRight: 12,
  },
  // Longer text scrolls inside the field.
  lines: { maxHeight: 150, paddingVertical: 13, textAlignVertical: 'top' },
  toggle: {
    width: 48,
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.5 },
  below: {
    minHeight: 26,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  belowTall: { minHeight: 48 },
  problem: {
    flex: 1,
    fontFamily: 'Lato_400Regular',
    fontSize: 14,
    lineHeight: 19,
    paddingTop: 4,
  },
});
