import { Alert, Linking, Share, StyleSheet, Text } from 'react-native';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import { Feather, MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '@/components/ThemeContext';
import { Page, Section } from '@/components/ui/Page';
import { FoldRow, LinkRow } from '@/components/ui/Row';

const SUPPORT_EMAIL = 'Ahmed.yusuf.6770@gmail.com';

const QUESTIONS = [
  {
    title: 'How does the Spaced Repetition algorithm work?',
    more: 'You review each card just before you would forget it. After the answer you say how well you remembered it. A card you forgot comes back within minutes, one you knew after days, and later each time. The time is on each button.',
  },
  {
    title: 'Why did my timer stop?',
    more: 'It goes on when you leave the app, lock your phone or close the app. It only waits when you or a friend paused it, after a long break, and when you turned off that sessions or breaks start by themselves in Settings.',
  },
  {
    title: 'Can I use Pomodoro without internet?',
    more: 'Yes. Only studying with a friend needs a connection. If it is lost, both timers go on by themselves and agree again as soon as it is back.',
  },
  {
    title: 'Does Active Recall work offline?',
    more: 'New questions and grading need a connection. A topic you have started goes on without one, and for a topic you had before you get the questions from last time.',
  },
  {
    title: 'Why are notifications not showing?',
    more: 'Check device notification permissions, in-app notification settings, and battery optimization restrictions.',
  },
  {
    title: 'How can I report a glitch quickly?',
    more: 'Use “Report a Bug” below. It pre-fills reproducible context and device details to speed up diagnosis.',
  },
  {
    title: 'Where can I update Pomodoro behavior?',
    more: 'Open Settings → Study Settings → Pomodoro Settings to configure session duration and auto-start behavior.',
  },
  {
    title: 'What should I include in a bug report?',
    more: 'Include exact steps, expected behavior, actual behavior, and whether issue happens every time.',
  },
];

/** Common questions, and a way to reach the developer. */
export default function HelpSupport() {
  const { isDark, colors } = useTheme();
  const icon = { size: 20, color: colors.text };

  /**
   * Launches default mail client with prefilled support content.
   * Falls back to native share sheet when no mail app is available.
   */
  const openSupportEmail = async (mode: 'general' | 'bug') => {
    const appVersion = Constants.expoConfig?.version || 'unknown';
    const appBuild =
      (Constants.expoConfig as any)?.ios?.buildNumber ||
      (Constants.expoConfig as any)?.android?.versionCode ||
      'unknown';

    const deviceInfo = [
      `Model: ${Device.modelName || 'unknown'}`,
      `Brand: ${Device.brand || 'unknown'}`,
      `OS: ${Device.osName || 'unknown'} ${Device.osVersion || ''}`.trim(),
      `App Version: ${appVersion}`,
      `App Build: ${String(appBuild)}`,
      `Theme: ${isDark ? 'Dark' : 'Light'}`,
    ].join('\n');

    const subject =
      mode === 'bug'
        ? 'Focus Space - Bug Report'
        : 'Focus Space - Help Request';

    const plainBody =
      mode === 'bug'
        ? `Hi Support,\n\nI found a bug.\n\nWhat happened:\n[Describe the issue]\n\nSteps to reproduce:\n1) \n2) \n3) \n\nExpected result:\n[What should happen]\n\nActual result:\n[What happened]\n\n${deviceInfo}\n`
        : `Hi Support,\n\nI need help with:\n[Describe your question]\n\n${deviceInfo}\n`;

    const mailtoUrl = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(plainBody)}`;

    try {
      await Linking.openURL(mailtoUrl);
    } catch {
      try {
        await Share.share({
          title: subject,
          message: `Send this to ${SUPPORT_EMAIL}\n\nSubject: ${subject}\n\n${plainBody}`,
        });
      } catch {
        Alert.alert(
          'Email App Not Available',
          `No default email client is set on this device. Install/configure one and use: ${SUPPORT_EMAIL}`,
        );
      }
    }
  };

  return (
    <Page
      tag="Support"
      title="Help"
      accent="& Support"
      about="Find quick answers or contact support."
    >
      <Section title="Get in Touch">
        <LinkRow
          icon={<MaterialIcons name="mail-outline" {...icon} />}
          title="Contact Developer"
          about="Ask a question or share an idea"
          onPress={() => void openSupportEmail('general')}
        />
        <LinkRow
          icon={<Feather name="alert-circle" {...icon} />}
          title="Report a Bug"
          about="Starts an email with the details of your phone filled in"
          onPress={() => void openSupportEmail('bug')}
        />
        <Text
          selectable
          style={[styles.email, { color: colors.textSecondary }]}
        >
          Support email: {SUPPORT_EMAIL}
        </Text>
      </Section>

      <Section title="Frequently Asked Questions">
        {QUESTIONS.map((question) => (
          <FoldRow key={question.title} {...question} />
        ))}
      </Section>
    </Page>
  );
}

const styles = StyleSheet.create({
  email: { fontFamily: 'Lato_400Regular', fontSize: 14, lineHeight: 20 },
});
