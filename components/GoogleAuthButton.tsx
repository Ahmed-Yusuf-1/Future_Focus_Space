import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { useTheme } from './ThemeContext';
import { OrganicCard } from './OrganicCard';

interface GoogleAuthButtonProps {
  onPress: () => void;
  label?: string;
  disabled?: boolean;
  loading?: boolean;
}

// Reusable CTA for Google auth that keeps visual parity with OrganicCard buttons.
export function GoogleAuthButton({
  onPress,
  label = 'Continue with Google',
  disabled = false,
  loading = false,
}: GoogleAuthButtonProps) {
  const { isDark, colors } = useTheme();
  // Disable interaction when parent auth flow is busy.
  const isDisabled = disabled || loading;
  const buttonColor = isDark ? '#3E556D' : colors.bone;
  const iconColor = isDark ? colors.text : '#2C3E50';
  const iconNode = loading
    ? <ActivityIndicator size="small" color={iconColor} />
    : <FontAwesome name="google" size={18} color="#cc2415" />;

  return (
    <View style={styles.wrapper}>
      <OrganicCard
        title={label}
        icon={<View style={styles.iconWrapper}>{iconNode}</View>}
        onPress={isDisabled ? undefined : onPress}
        color={buttonColor}
        textColor={iconColor}
        height={50}
        width="100%"
        borderRadius={25}
        fontSize={16}
        showArrow={false}
        paddingVertical={0}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '70%',
    height: 55,
    alignSelf: 'center',
    marginTop: 10,
    opacity: 1,
  },
  iconWrapper: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.65)',
  },
});