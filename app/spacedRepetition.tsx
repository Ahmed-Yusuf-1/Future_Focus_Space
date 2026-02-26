import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useTheme } from '../components/ThemeContext';

// Placeholder screen for the Spaced Repetition module.
export default function SpacedRepetitionPage() {
  const { colors } = useTheme();
  return (
    <View style={[styles.container, { backgroundColor: colors.gradientStart }]}>
      <Text style={[styles.text, { color: colors.text }]}>Hello Spaced Repetition</Text>
    </View>
  );
}

// Minimal centered layout used by placeholder screens.
const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    fontSize: 24,
    fontWeight: '600',
  },
});