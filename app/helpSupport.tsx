import {
  Alert,
  Linking,
  Platform,
  Share,
  StyleSheet,
  Text,
} from 'react-native';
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
    title: 'Pomodoro or Deep Work?',
    more: 'Pomodoro has short sessions with breaks between them. That makes it easier to begin. Deep Work is one long session for one thing. It suits work that takes a while to get into, such as writing. Try both. Neither is better for everybody.',
  },
  {
    title: 'Does Active Recall work offline?',
    more: 'New questions and grading need a connection. A topic you have started goes on without one, and for a topic you had before you get the questions from last time.',
  },
  {
    title: 'Why are notifications not showing?',
    more: 'Two switches have to be on: Notifications in the Settings of this app, and notifications for Focus Space in the settings of your phone. If they come late, allow Focus Space to run in the background in the battery settings of your phone.',
  },
  {
    title: 'What counts for my daily goal?',
    more: 'Pomodoro sessions that you finish, and the time you spend in Deep Work. Breaks do not count, and neither does a Pomodoro session that you end early. You choose the goal in Settings, or turn it off there.',
  },
  {
    title: 'Can I use my flashcards on another phone?',
    more: 'Not yet. Your flashcards, your calendar and your progress are kept on this phone only. They are gone when you remove the app, unless your phone makes backups.',
  },
  {
    title: 'How do I change my name, email or password?',
    more: 'Open your profile and choose “Change your details”. If you sign in with Google, your email and password belong to your Google account.',
  },
  {
    title: 'Something does not work. What should I write?',
    more: 'Choose “Report a Bug” above. Tell us what you did, what you expected and what happened instead. The email already says which phone and version you have.',
  },
];

/** Common questions, and a way to reach the developer. */
export default function HelpSupport() {
  const { isDark, colors } = useTheme();
  const icon = { size: 20, color: colors.text };

  /** Opens the mail app with the details of the phone filled in. */
  const write = async (isBug: boolean) => {
    const { version, ios, android } = Constants.expoConfig ?? {};
    const build =
      Platform.OS === 'ios' ? ios?.buildNumber : android?.versionCode;
    const phone = [
      `Phone: ${Device.brand ?? ''} ${Device.modelName ?? 'unknown'}`,
      `System: ${Device.osName ?? ''} ${Device.osVersion ?? 'unknown'}`,
      `Focus Space: ${version ?? 'unknown'} (${build ?? 'unknown'})`,
      `Look: ${isDark ? 'dark' : 'light'}`,
    ].join('\n');
    const subject = isBug ? 'Focus Space: something is wrong' : 'Focus Space';
    const body = isBug
      ? `What I did:\n\n\nWhat I expected:\n\n\nWhat happened instead:\n\n\n${phone}\n`
      : `\n\n\n${phone}\n`;

    try {
      await Linking.openURL(
        `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`,
      );
    } catch {
      Alert.alert(
        'No mail app',
        `We could not open a mail app on this phone. You can write to ${SUPPORT_EMAIL} from anywhere.`,
        [
          { text: 'Close', style: 'cancel' },
          {
            text: 'Share the text',
            onPress: () =>
              void Share.share({
                title: subject,
                message: `To: ${SUPPORT_EMAIL}\n\n${body}`,
              }).catch(() => {}),
          },
        ],
      );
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
          onPress={() => void write(false)}
        />
        <LinkRow
          icon={<Feather name="alert-circle" {...icon} />}
          title="Report a Bug"
          about="Starts an email with the details of your phone filled in"
          onPress={() => void write(true)}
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
