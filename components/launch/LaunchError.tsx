import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import type { ErrorBoundaryProps } from 'expo-router';
import { ThemeProvider, useTheme } from '@/components/ThemeContext';
import { Button } from '@/components/ui/Button';

/**
 * Shown instead of a white screen when something breaks while drawing. It
 * brings its own theme and uses no custom layout, because the app's normal
 * frame may be what broke.
 */
export function LaunchError(props: ErrorBoundaryProps) {
  return (
    <ThemeProvider saved={null}>
      <Message {...props} />
    </ThemeProvider>
  );
}

function Message({ error, retry }: ErrorBoundaryProps) {
  const { colors } = useTheme();

  useEffect(() => {
    SplashScreen.hide();
    console.error(error);
  }, [error]);

  return (
    <View style={[styles.page, { backgroundColor: colors.gradientStart }]}>
      <Text
        style={[styles.title, { color: colors.text }]}
        accessibilityRole="header"
      >
        Something went wrong
      </Text>
      <Text style={[styles.body, { color: colors.text }]}>
        What you saved is still on this phone. Try again, and if it keeps
        happening, close the app and open it once more.
      </Text>
      <Button title="Try again" onPress={() => void retry()} />
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, justifyContent: 'center', padding: 28 },
  title: {
    fontFamily: 'PlayfairDisplay_400Regular',
    fontSize: 28,
    marginBottom: 12,
  },
  body: {
    fontFamily: 'Lato_400Regular',
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 28,
  },
});
