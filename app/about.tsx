import { StyleSheet, Text } from 'react-native';
import { useRouter } from 'expo-router';
import Constants from 'expo-constants';
import { Feather, Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/components/ThemeContext';
import { Page, Section } from '@/components/ui/Page';
import { FoldRow, LinkRow, Row } from '@/components/ui/Row';
import { useNavigationGuard } from '@/components/useNavigationGuard';

const HIGHLIGHTS = [
  {
    title: 'Study Together',
    about: 'One timer for you and a friend.',
    more: 'Invite a friend by email. You see the same time, and both of you can pause it or go on.',
    icon: 'users' as const,
  },
  {
    title: 'Nothing is lost',
    about: 'You can leave the app at any time.',
    more: 'The timer goes on when the app is closed. A topic in Active Recall and a review of your flashcards wait where you left them.',
    icon: 'refresh-ccw' as const,
  },
  {
    title: 'The way you like it',
    about: 'Session length, daily goal, reminders and sound.',
    more: 'You find all of it in Settings. Nothing there has to be changed to begin.',
    icon: 'sliders' as const,
  },
];

export default function About() {
  const router = useRouter();
  const goOnce = useNavigationGuard();
  const { colors } = useTheme();
  const icon = { size: 20, color: colors.text };
  const { name = 'Focus Space', version = '' } = Constants.expoConfig ?? {};

  return (
    <Page
      tag="About"
      title="About"
      accent="Focus Space"
      about="A study companion designed to help you build sustainable focus habits."
    >
      <Section title="What this app is for">
        <Row
          icon={<Ionicons name="sparkles-outline" {...icon} />}
          title="Clear, steady studying"
          about="A timer to stay with one thing, questions that make you remember, and flashcards that come back at the right time."
        />
        <Row
          icon={<Feather name="check-circle" {...icon} />}
          title="Start small"
          about="One session a day is a good beginning. Add more once that has become a habit."
        />
      </Section>

      <Section title="Key Highlights">
        {HIGHLIGHTS.map(({ icon: iconName, ...highlight }) => (
          <FoldRow
            key={highlight.title}
            icon={<Feather name={iconName} {...icon} />}
            {...highlight}
          />
        ))}
      </Section>

      <Section title="Need help getting started?">
        <LinkRow
          icon={<Feather name="help-circle" {...icon} />}
          title="Help & Support"
          about="Common questions and how to reach us"
          onPress={() => goOnce(() => router.push('/helpSupport'))}
        />
      </Section>

      <Text style={[styles.version, { color: colors.textSecondary }]}>
        {name} v{version}
      </Text>
    </Page>
  );
}

const styles = StyleSheet.create({
  version: {
    fontFamily: 'Lato_400Regular',
    fontSize: 14,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 28,
  },
});
