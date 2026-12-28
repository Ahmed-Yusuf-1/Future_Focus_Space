import { StyleSheet, Text, View } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { useTheme } from '../ThemeContext';
import { passwordRules } from './fields';

/** What the password still needs, ticked off while typing. */
export function PasswordChecklist({ password }: { password: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.rules}>
      {passwordRules(password).map(({ label, isMet }) => (
        <View
          key={label}
          style={styles.rule}
          accessible
          accessibilityLabel={`${label}, ${isMet ? 'done' : 'still needed'}`}
        >
          <FontAwesome
            name={isMet ? 'check-circle' : 'circle-o'}
            size={16}
            color={isMet ? colors.successText : colors.placeholder}
            style={styles.ruleIcon}
          />
          <Text
            style={[
              styles.ruleText,
              { color: isMet ? colors.successText : colors.text },
            ]}
          >
            {label}
          </Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  rules: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 6,
    marginBottom: 18,
  },
  rule: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: '50%',
    paddingRight: 8,
  },
  ruleIcon: { width: 22 },
  ruleText: {
    flexShrink: 1,
    fontFamily: 'Lato_400Regular',
    fontSize: 14,
    lineHeight: 20,
  },
});
