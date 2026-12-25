import type { ReactNode } from 'react';
import { StyleSheet, Text } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { useIsFocused } from 'expo-router/react-navigation';
import { Logo } from '../brand/Logo';
import { useTheme } from '../ThemeContext';
import { Button } from '../ui/Button';
import { FormPage } from '../ui/FormPage';
import { useKeyboard } from '../ui/useKeyboard';

/** The shared top of sign in, sign up and password reset. */
export function EntryPage({
  subtitle,
  logoScale = 1,
  children,
}: {
  subtitle: string;
  logoScale?: number;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const isFocused = useIsFocused();
  const isTyping = useKeyboard();

  return (
    <FormPage>
      <Logo isActive={isFocused} isCompact={isTyping} scale={logoScale} />
      <Text
        style={[styles.subtitle, { color: colors.text }]}
        accessibilityRole="header"
      >
        {subtitle}
      </Text>
      {children}
    </FormPage>
  );
}

export function GoogleButton({
  onPress,
  isBusy,
  isDisabled,
}: {
  onPress: () => void;
  isBusy: boolean;
  isDisabled: boolean;
}) {
  return (
    <Button
      kind="plain"
      title="Continue with Google"
      icon={<FontAwesome name="google" size={20} color="#D93025" />}
      onPress={onPress}
      isBusy={isBusy}
      isDisabled={isDisabled}
    />
  );
}

const styles = StyleSheet.create({
  subtitle: {
    fontFamily: 'Lato_400Regular',
    fontSize: 17,
    lineHeight: 24,
    textAlign: 'center',
    marginBottom: 20,
  },
});
