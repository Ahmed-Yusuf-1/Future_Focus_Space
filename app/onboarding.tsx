import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { useIsFocused } from 'expo-router/react-navigation';
import { Logo } from '@/components/brand/Logo';
import { openWhenReady } from '@/components/session/openedLink';
import { finishOnboarding, useSessionUser } from '@/components/session/session';
import { useTheme, type ThemeColors } from '@/components/ThemeContext';
import { Button } from '@/components/ui/Button';
import { FormPage } from '@/components/ui/FormPage';

type Start = {
  route: string;
  title: string;
  text: string;
  icon: React.ComponentProps<typeof MaterialCommunityIcons>['name'];
  color: (colors: ThemeColors) => string;
};

const STARTS: Start[] = [
  {
    route: '/pomodoro',
    title: 'Focus for a while',
    text: 'Start a timer for the thing you have to do now.',
    icon: 'timer-sand',
    color: (colors) => colors.beige,
  },
  {
    route: '/activeRecall',
    title: 'Test what I know',
    text: 'Turn your notes into questions and answer them.',
    icon: 'brain',
    color: (colors) => colors.green,
  },
  {
    route: '/spacedRepetition',
    title: 'Remember something for longer',
    text: 'Make flashcards that come back just in time.',
    icon: 'repeat',
    color: (colors) => colors.blue,
  },
];

/**
 * One question instead of a tour. People learn an app by doing the first
 * thing in it, so the answer opens that thing.
 */
export default function Onboarding() {
  const { colors } = useTheme();
  const user = useSessionUser();
  const isFocused = useIsFocused();
  const [chosen, setChosen] = useState<string | null>(null);
  const name = user?.displayName?.trim().split(/\s+/)[0];

  // Leaves once the choice has been drawn, so that the tap can be seen.
  useEffect(() => {
    if (!chosen) return;
    const timer = setTimeout(() => {
      if (chosen !== 'home') openWhenReady(chosen);
      finishOnboarding();
    }, 140);
    return () => clearTimeout(timer);
  }, [chosen]);

  const choose = (route: string) => {
    if (chosen) return;
    void Haptics.selectionAsync().catch(() => {});
    setChosen(route);
  };

  return (
    <FormPage>
      <Logo isActive={isFocused} scale={0.7} />
      <Text
        style={[styles.title, { color: colors.text }]}
        accessibilityRole="header"
      >
        {name ? `Welcome, ${name}.` : 'Welcome.'}
      </Text>
      <Text style={[styles.question, { color: colors.text }]}>
        What would you like to do first?
      </Text>

      <View style={styles.starts}>
        {STARTS.map((start) => (
          <Pressable
            key={start.route}
            onPress={() => choose(start.route)}
            accessibilityRole="button"
            accessibilityLabel={`${start.title}. ${start.text}`}
            style={({ pressed }) => [
              styles.start,
              { backgroundColor: start.color(colors) },
              (pressed || chosen === start.route) && styles.startPressed,
              chosen !== null && chosen !== start.route && styles.startFaded,
            ]}
          >
            <View style={[styles.icon, { backgroundColor: colors.iconBadge }]}>
              <MaterialCommunityIcons
                name={start.icon}
                size={24}
                color={colors.text}
              />
            </View>
            <View style={styles.startText}>
              <Text style={[styles.startTitle, { color: colors.text }]}>
                {start.title}
              </Text>
              <Text style={[styles.startBody, { color: colors.text }]}>
                {start.text}
              </Text>
            </View>
          </Pressable>
        ))}
      </View>
      <Button
        kind="link"
        title="Look around first"
        onPress={() => choose('home')}
      />
    </FormPage>
  );
}

const styles = StyleSheet.create({
  title: {
    fontFamily: 'PlayfairDisplay_400Regular',
    fontSize: 32,
    includeFontPadding: false,
    textAlign: 'center',
  },
  question: {
    fontFamily: 'Lato_400Regular',
    fontSize: 18,
    lineHeight: 26,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 22,
  },
  starts: { gap: 12, marginBottom: 10 },
  start: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 88,
    borderRadius: 26,
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 14,
  },
  startPressed: { transform: [{ scale: 0.975 }] },
  startFaded: { opacity: 0.45 },
  icon: {
    width: 48,
    height: 48,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  startText: { flex: 1 },
  startTitle: {
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    fontSize: 20,
    includeFontPadding: false,
  },
  startBody: { fontFamily: 'Lato_400Regular', fontSize: 15, lineHeight: 21 },
});
