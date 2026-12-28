import { View, StyleSheet } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { Feather, Ionicons, MaterialIcons } from '@expo/vector-icons';
import { tellNotSaved } from '@/components/data/problem';
import { OrganicCard, organicTheme } from '@/components/OrganicCard';
import { signOutHere } from '@/components/session/session';
import {
  changeSetting,
  GOALS,
  useSettings,
  type Settings as Saved,
} from '@/components/settings';
import { useTheme } from '@/components/ThemeContext';
import { Page, Section } from '@/components/ui/Page';
import { Choices, LinkRow, Row, SwitchRow } from '@/components/ui/Row';
import { useNavigationGuard } from '@/components/useNavigationGuard';

export default function Settings() {
  const router = useRouter();
  const goOnce = useNavigationGuard();
  const { notifications, sound, dailyGoal } = useSettings();
  const { isDark, toggleTheme, colors } = useTheme();
  const open = (screen: Href) => () => goOnce(() => router.push(screen));

  // What follows from it, such as clearing reminders, happens where it belongs.
  const change = <Name extends keyof Saved>(name: Name, value: Saved[Name]) => {
    changeSetting(name, value).catch((error) =>
      tellNotSaved('This setting', error),
    );
  };

  const icon = { size: 20, color: colors.text };
  const onButton = isDark ? colors.textOnDark : organicTheme.bone;

  return (
    <Page
      tag="Preferences"
      title="Your"
      accent="Settings"
      about="Customize your learning experience to match your style."
    >
      <Section title="General">
        <SwitchRow
          icon={<Ionicons name="notifications-outline" {...icon} />}
          title="Notifications"
          about="The timer, reminders and invitations"
          isOn={notifications}
          onChange={(isOn) => change('notifications', isOn)}
        />
        <SwitchRow
          icon={<Ionicons name="volume-high-outline" {...icon} />}
          title="Sound Effects"
          about="The end of a session and reminders"
          isOn={sound}
          onChange={(isOn) => change('sound', isOn)}
        />
        <SwitchRow
          icon={<Ionicons name="moon-outline" {...icon} />}
          title="Dark Mode"
          about="Follows your phone until you change it"
          isOn={isDark}
          onChange={toggleTheme}
        />
      </Section>

      <Section title="Study Settings">
        <LinkRow
          icon={<MaterialIcons name="timer" {...icon} />}
          title="Pomodoro Settings"
          about="Session length and what starts by itself"
          onPress={open('/autoStartTimers')}
        />
        <Row
          icon={<Feather name="target" {...icon} />}
          title="Daily goal"
          about="Minutes of focus with the timer. Your profile and the calendar show how far you are."
        >
          <Choices
            label="Daily goal"
            options={GOALS.map((minutes) => ({
              value: minutes,
              title: minutes ? `${minutes} min` : 'Off',
            }))}
            value={dailyGoal}
            onChange={(minutes) => change('dailyGoal', minutes)}
            width={56}
          />
        </Row>
      </Section>

      <Section title="Privacy & Support">
        <LinkRow
          icon={<Feather name="shield" {...icon} />}
          title="Privacy & Security"
          about="Your data, and deleting your account"
          onPress={open('/privacySecurity')}
        />
        <LinkRow
          icon={<Feather name="help-circle" {...icon} />}
          title="Help & Support"
          about="Questions, contact and reporting a bug"
          onPress={open('/helpSupport')}
        />
        <LinkRow
          icon={<Feather name="info" {...icon} />}
          title="About"
          about="App version and info"
          onPress={open('/about')}
        />
      </Section>

      <View style={styles.logOut}>
        <OrganicCard
          title="Log Out"
          color={isDark ? colors.charcoal : organicTheme.charcoal}
          textColor={onButton}
          height={55}
          borderRadius={20}
          fontSize={17}
          showArrow={false}
          // The route guards show the sign-in screen and clear the history.
          onPress={() => void signOutHere()}
          icon={<MaterialIcons name="logout" size={20} color={onButton} />}
        />
      </View>
    </Page>
  );
}

const styles = StyleSheet.create({ logOut: { marginTop: 32 } });
