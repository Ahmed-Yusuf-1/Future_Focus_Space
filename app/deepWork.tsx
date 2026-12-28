import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useFocusEffect } from 'expo-router/react-navigation';
import { CouldNotRead } from '@/components/data/CouldNotRead';
import { newId } from '@/components/data/newId';
import { Begin } from '@/components/deepWork/Begin';
import {
  begin,
  finish,
  keepForLater,
  letGo,
  type Later,
} from '@/components/deepWork/rules';
import { Running } from '@/components/deepWork/Running';
import { SessionCard } from '@/components/deepWork/SessionCard';
import { useDeepWork } from '@/components/deepWork/useDeepWork';
import { useTheme } from '@/components/ThemeContext';
import { isDeep, isWaiting } from '@/components/timer/clock';
import { showTimerOnScreen } from '@/components/timer/signals';
import {
  endDeepTimer,
  endTimer,
  signalsAllowed,
  startTimer,
  useIsTimerKnown,
  useTimer,
} from '@/components/timer/timer';
import { useTogether } from '@/components/together/session';
import { BigButton } from '@/components/ui/BigButton';
import { CheckRow } from '@/components/ui/CheckRow';
import { Notice } from '@/components/ui/Notice';
import { Page, Section } from '@/components/ui/Page';
import { LinkRow } from '@/components/ui/Row';
import { useNavigationGuard } from '@/components/useNavigationGuard';
import { askToNotify } from '@/components/usePushNotifications';

const REST = 'Take a real break now: get up, drink something, look far away.';

/** One long session on one thing. Research: docs/research/deep-work.md */
export default function DeepWork() {
  const params = useLocalSearchParams<{ goal?: string }>();
  const router = useRouter();
  const timer = useTimer();
  const isKnown = useIsTimerKnown();
  const together = useTogether();
  const { state, isFailed, load, change } = useDeepWork();
  const [news, setNews] = useState<{ text: string; isGood: boolean } | null>(
    null,
  );

  // While this is on screen, it says itself when the time is over.
  useFocusEffect(showTimerOnScreen);

  const isOurs = timer !== null && isDeep(timer);
  /** Minutes of a session of which nobody has said yet how it went. */
  const over =
    isOurs && isWaiting(timer) ? timer.length : (state?.endedAfter ?? null);

  const start = (
    ...[goal, length]: Parameters<Parameters<typeof Begin>[0]['onBegin']>
  ) => {
    setNews(null);
    change((now) => begin(now, goal, length, Date.now()));
    startTimer(length);
    // What was planned has begun, so it is not suggested again.
    if (params.goal) router.setParams({ goal: undefined });
    void askToNotify().then((isAllowed) => {
      if (isAllowed) signalsAllowed();
    });
  };
  const endEarly = () => {
    const minutes = endDeepTimer();
    if (minutes > 0) change((now) => ({ ...now, endedAfter: minutes }));
    else
      setNews({
        text: 'That was too short to count. Begin again when you are ready.',
        isGood: false,
      });
  };
  const answer = (isDone: boolean) => {
    if (over === null) return;
    change((now) => finish(now, over, isDone, Date.now()));
    if (isOurs) endTimer();
    setNews({
      text: isDone
        ? `Well done. ${REST}`
        : `You are ${over} minutes closer. ${REST}`,
      isGood: isDone,
    });
  };

  const later = state && (
    <ForLater
      thoughts={state.later}
      onDone={(id) => change((now) => letGo(now, id))}
    />
  );
  return (
    <Page
      tag="Focus Method"
      title="Deep"
      accent="work."
      about="One thing, for a long time, without a break."
      roomBelowField={60}
    >
      {news && over === null && !isOurs && (
        <View style={styles.top}>
          <Notice kind={news.isGood ? 'good' : 'calm'}>{news.text}</Notice>
        </View>
      )}
      {isFailed ? (
        <CouldNotRead what="Your session" onRetry={() => void load()} />
      ) : !isKnown || !state ? null : over !== null ? (
        <>
          <View style={styles.top}>
            <HowItWent minutes={over} goal={state.goal} onAnswer={answer} />
          </View>
          {later}
        </>
      ) : isOurs ? (
        <View style={styles.top}>
          <Running
            timer={timer}
            goal={state.goal}
            kept={state.later.length}
            onKeep={(text) =>
              change((now) => keepForLater(now, { id: newId(), text }))
            }
            onEnd={endEarly}
          />
        </View>
      ) : timer || together ? (
        <View style={styles.top}>
          <OtherTimer
            title={
              !together
                ? 'Your Pomodoro timer is on'
                : together.stage === 'waiting'
                  ? 'You have invited a friend'
                  : 'You are studying with a friend'
            }
          />
        </View>
      ) : (
        <Begin
          // Begins anew after each session, and with what the calendar says.
          key={params.goal ?? ''}
          state={state}
          goal={params.goal}
          onBegin={start}
        >
          {later}
        </Begin>
      )}
    </Page>
  );
}

function HowItWent({
  minutes,
  goal,
  onAnswer,
}: {
  minutes: number;
  goal: string;
  onAnswer: (isDone: boolean) => void;
}) {
  const { colors } = useTheme();
  return (
    <>
      <SessionCard
        above="Your session is over"
        minutes={minutes}
        below="minutes of deep work"
        goal={goal}
      />
      <Text style={[styles.question, { color: colors.text }]}>
        Did you get it done?
      </Text>
      <BigButton
        title="Yes, it is done"
        tone="green"
        onPress={() => onAnswer(true)}
      />
      <BigButton title="Not yet" tone="blue" onPress={() => onAnswer(false)} />
    </>
  );
}

/** There is one timer, and it may be the one for Pomodoro. */
function OtherTimer({ title }: { title: string }) {
  const { colors } = useTheme();
  const router = useRouter();
  const goOnce = useNavigationGuard();
  return (
    <LinkRow
      icon={<Feather name="clock" size={20} color={colors.text} />}
      title={title}
      about="Only one timer can be on at a time. End that one first."
      onPress={() => goOnce(() => router.push('/pomodoro'))}
    />
  );
}

/** What came to mind during a session. A tap takes it off the list. */
function ForLater({
  thoughts,
  onDone,
}: {
  thoughts: Later[];
  onDone: (id: string) => void;
}) {
  const { colors } = useTheme();
  if (thoughts.length === 0) return null;
  return (
    <Section title="Kept for later">
      <View
        style={[
          styles.list,
          { backgroundColor: colors.card, borderColor: colors.cardBorder },
        ]}
      >
        {thoughts.map(({ id, text }) => (
          <CheckRow
            key={id}
            text={text}
            isDone={false}
            onPress={() => onDone(id)}
          />
        ))}
      </View>
      <Text style={[styles.hint, { color: colors.textSecondary }]}>
        Tap one when you have taken care of it.
      </Text>
    </Section>
  );
}

const styles = StyleSheet.create({
  top: { marginTop: 20, gap: 14 },
  question: {
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    fontSize: 21,
    includeFontPadding: false,
    textAlign: 'center',
    marginTop: 8,
  },
  list: {
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  hint: { fontFamily: 'Lato_400Regular', fontSize: 14, lineHeight: 19 },
});
