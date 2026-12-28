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
    about: 'Collaborative Pomodoro sessions help you stay accountable.',
    more: 'Invite a friend and run synchronized sessions so both of you stay aligned on work and break cycles.',
    icon: 'users' as const,
  },
  {
    title: 'Session Recovery',
    about: 'Your progress is preserved when you return to the app.',
    more: 'Active sessions restore state after interruptions, so you can continue without rebuilding your flow.',
    icon: 'refresh-ccw' as const,
  },
  {
    title: 'Personalized Flow',
    about: 'Tune timers, reminders, and sound to match your routine.',
    more: 'Customize your setup to reduce friction and make deep work easier to repeat day after day.',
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
          about="Focus Space combines timers, active recall, and spaced repetition to help you study with clarity and consistency."
        />
        <Row
          icon={<Feather name="check-circle" {...icon} />}
          title="Best practice"
          about="Start with one realistic daily focus block, then increase duration gradually as consistency improves."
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
