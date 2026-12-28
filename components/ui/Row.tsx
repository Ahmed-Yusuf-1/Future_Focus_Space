import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useTheme } from '../ThemeContext';

type Props = {
  icon: ReactNode;
  title: string;
  about?: string;
  /** Goes under the text, such as choices or a button. */
  children?: ReactNode;
};

/** A card with an icon and some text. */
export function Row({ icon, title, about, children }: Props) {
  const look = useCard();
  return (
    <View style={[styles.card, look]}>
      <Label icon={icon} title={title} about={about} isGrouped={!children}>
        {children}
      </Label>
    </View>
  );
}

/** A card that opens something. */
export function LinkRow({
  icon,
  title,
  about,
  onPress,
  opens = 'page',
  isBusy = false,
}: Omit<Props, 'children'> & {
  onPress: () => void;
  /** Whether it stays in the app or leaves it. */
  opens?: 'page' | 'browser';
  isBusy?: boolean;
}) {
  const { colors } = useTheme();
  const look = useCard();
  return (
    <Pressable
      onPress={onPress}
      disabled={isBusy}
      accessibilityRole={opens === 'browser' ? 'link' : 'button'}
      accessibilityLabel={about ? `${title}. ${about}` : title}
      accessibilityHint={
        opens === 'browser' ? 'Opens in your browser' : undefined
      }
      accessibilityState={{ busy: isBusy, disabled: isBusy }}
      style={({ pressed }) => [styles.card, look, pressed && styles.pressed]}
    >
      <Label icon={icon} title={title} about={about} />
      {isBusy ? (
        <ActivityIndicator size="small" color={colors.text} />
      ) : (
        <Feather
          name={opens === 'browser' ? 'external-link' : 'chevron-right'}
          size={20}
          color={colors.textSecondary}
        />
      )}
    </Pressable>
  );
}

/** A card with a switch. A tap anywhere on it turns it on or off. */
export function SwitchRow({
  icon,
  title,
  about,
  isOn,
  onChange,
}: Omit<Props, 'children'> & {
  isOn: boolean;
  onChange: (isOn: boolean) => void;
}) {
  const { colors, isDark } = useTheme();
  const look = useCard();
  return (
    <Pressable
      onPress={() => onChange(!isOn)}
      accessibilityRole="switch"
      accessibilityLabel={about ? `${title}. ${about}` : title}
      accessibilityState={{ checked: isOn }}
      style={({ pressed }) => [styles.card, look, pressed && styles.pressed]}
    >
      <Label icon={icon} title={title} about={about} />
      <View
        pointerEvents="none"
        importantForAccessibility="no-hide-descendants"
        accessibilityElementsHidden
      >
        <Switch
          value={isOn}
          trackColor={
            isDark
              ? { false: '#4A4F57', true: '#5E8A74' }
              : { false: '#B9BDBB', true: '#7FA08A' }
          }
          thumbColor={isDark ? '#E8E2D9' : '#FFFFFF'}
          ios_backgroundColor={isDark ? '#4A4F57' : colors.switchTrackOff}
        />
      </View>
    </Pressable>
  );
}

/** A card that unfolds to say more. */
export function FoldRow({
  icon,
  title,
  about,
  more,
}: Omit<Props, 'children' | 'icon'> & { icon?: ReactNode; more: string }) {
  const { colors } = useTheme();
  const look = useCard();
  const [isOpen, setIsOpen] = useState(false);
  return (
    <Pressable
      onPress={() => setIsOpen((wasOpen) => !wasOpen)}
      accessibilityRole="button"
      accessibilityLabel={[title, about, isOpen && more]
        .filter(Boolean)
        .join('. ')}
      accessibilityState={{ expanded: isOpen }}
      style={({ pressed }) => [styles.card, look, pressed && styles.pressed]}
    >
      <Label icon={icon} title={title} about={about}>
        {isOpen && (
          <Animated.Text
            entering={FadeIn.duration(200)}
            style={[styles.more, { color: colors.text }]}
          >
            {more}
          </Animated.Text>
        )}
      </Label>
      <Feather
        name={isOpen ? 'chevron-up' : 'chevron-down'}
        size={20}
        color={colors.textSecondary}
      />
    </Pressable>
  );
}

/** A few answers next to each other, of which one is picked. */
export function Choices<Value extends string | number>({
  label,
  options,
  value,
  onChange,
  width = 72,
}: {
  label: string;
  options: { value: Value; title: string; about?: string }[];
  value: Value;
  onChange: (value: Value) => void;
  /** Each is at least so wide. What does not fit goes on in the next line. */
  width?: number;
}) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  return (
    <View
      style={styles.choices}
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
    >
      {options.map((option) => {
        const isPicked = option.value === value;
        return (
          <Pressable
            key={option.value}
            onPress={() => onChange(option.value)}
            accessibilityRole="radio"
            accessibilityLabel={[option.title, option.about]
              .filter(Boolean)
              .join('. ')}
            accessibilityState={{ checked: isPicked }}
            style={({ pressed }) => [
              styles.choice,
              {
                flexBasis: width * fontScale,
                backgroundColor: isPicked ? colors.green : colors.iconBadge,
                borderColor: isPicked ? colors.charcoal : colors.cardBorder,
              },
              pressed && styles.pressed,
            ]}
          >
            <Text style={[styles.choiceText, { color: colors.text }]}>
              {option.title}
            </Text>
            {option.about && (
              <Text
                style={[styles.choiceAbout, { color: colors.textSecondary }]}
              >
                {option.about}
              </Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

function useCard() {
  const { colors } = useTheme();
  return { backgroundColor: colors.card, borderColor: colors.cardBorder };
}

function Label({
  icon,
  title,
  about,
  isGrouped = false,
  children,
}: Omit<Props, 'icon'> & { icon?: ReactNode; isGrouped?: boolean }) {
  const { colors } = useTheme();
  return (
    <>
      {icon && (
        <View
          style={[styles.icon, { backgroundColor: colors.iconBadge }]}
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
        >
          {icon}
        </View>
      )}
      <View style={styles.text}>
        {/* Read as one piece instead of line by line. */}
        <View accessible={isGrouped}>
          <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
          {about && (
            <Text style={[styles.about, { color: colors.textSecondary }]}>
              {about}
            </Text>
          )}
        </View>
        {children && <View style={styles.below}>{children}</View>}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  card: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
  },
  pressed: { opacity: 0.6 },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1 },
  title: { fontFamily: 'Lato_400Regular', fontSize: 16, lineHeight: 22 },
  about: {
    fontFamily: 'Lato_400Regular',
    fontSize: 14,
    lineHeight: 19,
    marginTop: 1,
  },
  below: { marginTop: 10 },
  more: {
    fontFamily: 'Lato_400Regular',
    fontSize: 15,
    lineHeight: 22,
  },
  choices: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    alignSelf: 'stretch',
  },
  choice: {
    flexGrow: 1,
    minHeight: 48,
    borderWidth: 1.5,
    borderRadius: 14,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceAbout: {
    fontFamily: 'Lato_400Regular',
    fontSize: 14,
    lineHeight: 19,
    textAlign: 'center',
  },
  choiceText: { fontFamily: 'Lato_400Regular', fontSize: 15, lineHeight: 21 },
});
