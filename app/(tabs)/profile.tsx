import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useRouter, type Href } from 'expo-router';
import { minutesInWords } from '@/components/calendar/days';
import { useMinute } from '@/components/calendar/useMinute';
import {
  readFocusMinutes,
  readStreak,
  readStudied,
} from '@/components/data/activity';
import { CouldNotRead } from '@/components/data/CouldNotRead';
import { dateKeyOf } from '@/components/data/dates';
import { countLearned, readDecks } from '@/components/data/decks';
import { readEvents } from '@/components/data/events';
import { useReading } from '@/components/data/useReading';
import { nextStep, shortTime } from '@/components/profile/nextStep';
import { Picture } from '@/components/profile/Picture';
import { useSessionUser } from '@/components/session/session';
import { useSettings } from '@/components/settings';
import { useTheme } from '@/components/ThemeContext';
import { Page, Section } from '@/components/ui/Page';
import { ProgressLine } from '@/components/ui/ProgressLine';
import { LinkRow } from '@/components/ui/Row';
import { useNavigationGuard } from '@/components/useNavigationGuard';

async function read() {
  const today = dateKeyOf(new Date());
  const [focus, streak, learned, studied, decks, events] = await Promise.all([
    readFocusMinutes(),
    readStreak(),
    countLearned(),
    readStudied(today, today),
    readDecks(),
    readEvents(today),
  ]);
  return {
    focus,
    streak,
    learned,
    focusToday: studied[today]?.focusMinutes ?? 0,
    due: decks.reduce((sum, deck) => sum + deck.dueCount, 0),
    events: events.filter((event) => event.dateKey === today),
  };
}

/** Who somebody is here, how far they have come, and what is next. */
export default function Profile() {
  const { colors } = useTheme();
  const router = useRouter();
  const goOnce = useNavigationGuard();
  const user = useSessionUser();
  const { dailyGoal } = useSettings();
  const now = useMinute();
  const { status, value, reload } = useReading(read);
  const open = (route: string) => () =>
    goOnce(() => router.push(route as Href));

  const name = user?.displayName?.trim() || null;
  const since =
    user?.createdAt &&
    new Date(user.createdAt).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });
  const next =
    value &&
    nextStep(
      {
        due: value.due,
        events: value.events,
        focusToday: value.focusToday,
        goal: dailyGoal,
      },
      now,
    );
  const text = [styles.text, { color: colors.text }];

  return (
    <Page
      tag="Your Profile"
      title="Hello,"
      accent={name ? `${name.split(/\s+/)[0]}.` : 'there.'}
      about="How far you have come, and what is next."
    >
      <View
        accessible
        style={[
          styles.card,
          styles.person,
          { backgroundColor: colors.card, borderColor: colors.cardBorder },
        ]}
      >
        <Picture url={user?.photoURL ?? null} size={72} />
        <View style={styles.about}>
          <Text style={[styles.name, { color: colors.text }]}>
            {name ?? 'No name yet'}
          </Text>
          <Text style={[styles.small, { color: colors.textSecondary }]}>
            {user?.email}
          </Text>
          {since && (
            <Text style={[styles.small, { color: colors.textSecondary }]}>
              Here since {since}
            </Text>
          )}
        </View>
      </View>

      <Section title="Today">
        {dailyGoal > 0 && value && (
          <View
            style={[
              styles.card,
              { backgroundColor: colors.card, borderColor: colors.cardBorder },
            ]}
          >
            <Text style={text}>
              {value.focusToday >= dailyGoal
                ? 'You have reached your goal.'
                : 'Your daily goal'}
            </Text>
            <ProgressLine
              text={`${Math.round(value.focusToday)} of ${minutesInWords(dailyGoal)} of focus`}
              share={Math.min(1, value.focusToday / dailyGoal)}
            />
          </View>
        )}
        {next && (
          <LinkRow
            icon={
              <Feather name="arrow-up-right" size={20} color={colors.text} />
            }
            title={next.title}
            about={next.about}
            onPress={open(next.route)}
          />
        )}
        {dailyGoal === 0 && (
          <LinkRow
            icon={<Feather name="target" size={20} color={colors.text} />}
            title="Set a daily goal"
            about="Seeing how far you are makes it easier to keep going"
            onPress={open('/settings')}
          />
        )}
      </Section>

      <Section title="Your progress">
        {status === 'failed' ? (
          <CouldNotRead what="Your progress" onRetry={() => void reload()} />
        ) : (
          <View style={styles.tiles}>
            <Tile
              color={colors.green}
              icon="time-outline"
              // Unknown until it was read. That is not the same as none.
              value={value ? shortTime(value.focus) : '–'}
              label="Focus time"
            />
            <Tile
              color={colors.beige}
              icon="flame-outline"
              value={value ? `${value.streak}` : '–'}
              label={value?.streak === 1 ? 'Day in a row' : 'Days in a row'}
            />
            <Tile
              color={colors.blue}
              icon="albums-outline"
              value={value ? `${value.learned}` : '–'}
              label={value?.learned === 1 ? 'Card learned' : 'Cards learned'}
            />
          </View>
        )}
        <LinkRow
          icon={<Feather name="calendar" size={20} color={colors.text} />}
          title="Every day so far"
          about="In the calendar, a darker day is one with more studying"
          onPress={open('/calendar')}
        />
      </Section>

      <Section title="Account">
        <LinkRow
          icon={
            <MaterialCommunityIcons
              name="account-edit-outline"
              size={22}
              color={colors.text}
            />
          }
          title="Change your details"
          about={
            user?.providers.includes('password')
              ? 'Picture, name, email and password'
              : 'Picture and name'
          }
          onPress={open('/editProfile')}
        />
      </Section>
    </Page>
  );
}

function Tile({
  color,
  icon,
  value,
  label,
}: {
  color: string;
  icon: 'time-outline' | 'flame-outline' | 'albums-outline';
  value: string;
  label: string;
}) {
  const { colors } = useTheme();
  const { fontScale } = useWindowDimensions();
  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${value}`}
      style={[
        styles.tile,
        // Large text goes on in the next line.
        { backgroundColor: color, flexBasis: 92 * fontScale },
      ]}
    >
      <Ionicons name={icon} size={20} color={colors.text} />
      <Text style={[styles.value, { color: colors.text }]}>{value}</Text>
      <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 24, padding: 18, gap: 10 },
  person: {
    marginTop: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  about: { flex: 1, gap: 2 },
  name: {
    fontFamily: 'PlayfairDisplay_400Regular',
    fontSize: 22,
    lineHeight: 30,
  },
  small: { fontFamily: 'Lato_400Regular', fontSize: 14, lineHeight: 19 },
  text: { fontFamily: 'Lato_400Regular', fontSize: 16, lineHeight: 22 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  tile: {
    flexGrow: 1,
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 6,
    alignItems: 'center',
    gap: 2,
  },
  value: {
    fontFamily: 'PlayfairDisplay_400Regular',
    fontSize: 24,
    lineHeight: 34,
    fontVariant: ['lining-nums'],
  },
  label: {
    fontFamily: 'Lato_400Regular',
    fontSize: 14,
    lineHeight: 19,
    textAlign: 'center',
  },
});
