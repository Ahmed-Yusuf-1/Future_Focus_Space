import { useCallback, useState } from 'react';
import { ActivityIndicator, Linking } from 'react-native';
import { Feather, Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import {
  dayName,
  firstDayOf,
  lastDayOf,
  minutesInWords,
  monthOf,
  startOf,
  timeName,
} from '@/components/calendar/days';
import {
  EventDialog,
  toLook,
  toPlan,
  type Opened,
} from '@/components/calendar/EventDialog';
import { MonthCard } from '@/components/calendar/MonthCard';
import { TwoWeeks } from '@/components/calendar/TwoWeeks';
import { useMinute } from '@/components/calendar/useMinute';
import {
  askForReminders,
  updateEventReminders,
  whyNoReminders,
} from '@/components/calendarReminders';
import { readStudied, type Studied } from '@/components/data/activity';
import { CouldNotRead } from '@/components/data/CouldNotRead';
import { dateKeyOf } from '@/components/data/dates';
import { readEvents, type StudyEvent } from '@/components/data/events';
import { useReading } from '@/components/data/useReading';
import { goalInWords } from '@/components/profile/nextStep';
import { changeSetting, useSettings } from '@/components/settings';
import { useTheme } from '@/components/ThemeContext';
import { Page, Section } from '@/components/ui/Page';
import { ProgressLine } from '@/components/ui/ProgressLine';
import { LinkRow, Row } from '@/components/ui/Row';

const NEXT = 5;

/** What somebody has planned, and how much they have studied. */
export default function Calendar() {
  const { colors } = useTheme();
  const { dailyGoal } = useSettings();
  const now = useMinute();
  const today = dateKeyOf(new Date(now));
  // Today moves on at midnight, a day that was picked stays.
  const [picked, setPicked] = useState<string | null>(null);
  const selected = picked ?? today;
  const [browsed, setBrowsed] = useState<string | null>(null);
  const month = browsed ?? monthOf(selected);
  const [opened, setOpened] = useState<Opened | null>(null);

  const first = firstDayOf(month);
  const from = first < today ? first : today;
  const read = useCallback(
    async () => ({
      events: await readEvents(from),
      studied: await readStudied(first, lastDayOf(month)),
      problem: await whyNoReminders(),
    }),
    [from, first, month],
  );
  const { status, value, reload } = useReading(read);

  const events = value?.events ?? [];
  const eventsOn = (dateKey: string) =>
    events.filter((event) => event.dateKey === dateKey);
  const later = events.filter(
    (event) => startOf(event) > now && event.dateKey !== selected,
  );
  const select = (dateKey: string) => {
    setPicked(dateKey === today ? null : dateKey);
    setBrowsed(null);
  };
  const icon = (name: 'bell-off' | 'plus') => (
    <Feather name={name} size={20} color={colors.text} />
  );
  const eventRow = (event: StudyEvent, withDay = false) => (
    <LinkRow
      key={event.id}
      icon={<TechniqueIcon technique={event.technique} />}
      title={event.title}
      about={[
        [withDay && dayName(event.dateKey, today), timeName(event.time)]
          .filter(Boolean)
          .join(', '),
        `${event.technique}, ${minutesInWords(event.durationMinutes)}`,
      ].join('\n')}
      onPress={() => setOpened(toLook(event))}
    />
  );

  return (
    <>
      <Page
        tag="Your Schedule"
        title="Study"
        accent="calendar."
        about="What you plan, and what you have done."
      >
        <MonthCard
          month={month}
          today={today}
          selected={selected}
          studied={(dateKey) => minutesOf(value?.studied[dateKey])}
          planned={(dateKey) => eventsOn(dateKey).length}
          onMonth={setBrowsed}
          onSelect={select}
        />

        <Section title={dayName(selected, today)}>
          {status === 'failed' ? (
            <CouldNotRead what="Your calendar" onRetry={() => void reload()} />
          ) : !value ? (
            <ActivityIndicator size="large" color={colors.text} />
          ) : (
            <>
              {selected <= today && (
                <StudiedRow
                  studied={value.studied[selected]}
                  // An earlier day may have had another goal, or none.
                  goal={selected === today ? dailyGoal : 0}
                />
              )}
              {eventsOn(selected).map((event) => eventRow(event))}
              {selected >= today && (
                <LinkRow
                  icon={icon('plus')}
                  title="Plan a session"
                  about={
                    eventsOn(selected).length
                      ? undefined
                      : 'Nothing is planned for this day'
                  }
                  onPress={() => setOpened(toPlan(selected))}
                />
              )}
              {value.problem && events.some((it) => startOf(it) > now) && (
                <LinkRow
                  icon={icon('bell-off')}
                  title="You will not be reminded"
                  about={
                    value.problem === 'setting'
                      ? 'Notifications are off. Tap to turn them on.'
                      : 'Your phone does not allow notifications from Focus Space. Tap to open its settings.'
                  }
                  onPress={() => {
                    if (value.problem === 'phone') void Linking.openSettings();
                    else
                      void changeSetting('notifications', true)
                        .then(askForReminders)
                        .catch(() => {})
                        .then(updateEventReminders)
                        .then(reload);
                  }}
                />
              )}
            </>
          )}
        </Section>

        {value && later.length > 0 && (
          <Section title="Coming up">
            {later.slice(0, NEXT).map((event) => eventRow(event, true))}
          </Section>
        )}
        {value && (
          <Section title="Next two weeks">
            <TwoWeeks
              today={today}
              minutesOn={(dateKey) =>
                eventsOn(dateKey).reduce(
                  (sum, event) => sum + event.durationMinutes,
                  0,
                )
              }
              onSelect={select}
            />
          </Section>
        )}
      </Page>
      <EventDialog
        opened={opened}
        now={now}
        onClose={() => setOpened(null)}
        onSaved={(event) => {
          setOpened(null);
          select(event.dateKey);
          void askForReminders()
            .catch(() => {})
            .then(updateEventReminders)
            .then(reload);
        }}
        onDeleted={() => {
          setOpened(null);
          void updateEventReminders().then(reload);
        }}
      />
    </>
  );
}

/** The app can be closed while the timer runs, so the longer of both counts. */
const minutesOf = (studied: Studied | undefined) =>
  studied ? Math.max(studied.focusMinutes, studied.minutesInApp) : 0;

function StudiedRow({
  studied,
  goal,
}: {
  studied: Studied | undefined;
  /** Minutes of focus. 0 is no goal. */
  goal: number;
}) {
  const { colors } = useTheme();
  const { sessions = 0, focusMinutes = 0, minutesInApp = 0 } = studied ?? {};
  const inApp =
    minutesInApp >= 1 && `${minutesInWords(minutesInApp)} in Focus Space`;
  return (
    <Row
      icon={<Ionicons name="time-outline" size={20} color={colors.text} />}
      title={
        sessions > 0
          ? `${minutesInWords(focusMinutes)} of focus`
          : inApp || 'Nothing studied'
      }
      about={
        sessions > 0
          ? [`${sessions} ${sessions === 1 ? 'session' : 'sessions'}`, inApp]
              .filter(Boolean)
              .join(', ')
          : undefined
      }
    >
      {goal > 0 && (
        <ProgressLine
          text={goalInWords(focusMinutes, goal)}
          share={Math.min(1, focusMinutes / goal)}
        />
      )}
    </Row>
  );
}

function TechniqueIcon({ technique }: { technique: string }) {
  const { colors } = useTheme();
  const name = /recall/i.test(technique)
    ? 'head-question-outline'
    : /pomodoro/i.test(technique)
      ? 'timer-outline'
      : /repetition|flashcard/i.test(technique)
        ? 'cards-outline'
        : /deep ?work/i.test(technique)
          ? 'waves'
          : 'book-open-variant';
  return <MaterialCommunityIcons name={name} size={20} color={colors.text} />;
}
