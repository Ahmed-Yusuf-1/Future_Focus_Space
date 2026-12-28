import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import LottieView from 'lottie-react-native';
import { AntDesign, MaterialCommunityIcons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useFocusEffect, useIsFocused } from 'expo-router/react-navigation';
import { OrganicCard, organicTheme } from '@/components/OrganicCard';
import { useSession } from '@/components/session/session';
import { withAccount } from '@/components/session/withAccount';
import { useSettings } from '@/components/settings';
import { useTheme } from '@/components/ThemeContext';
import type { Length } from '@/components/timer/clock';
import { Illustration } from '@/components/timer/Illustration';
import { usePlan } from '@/components/timer/plan';
import { PlanCard } from '@/components/timer/PlanCard';
import { PlanDialog } from '@/components/timer/PlanDialog';
import { RunningTimer } from '@/components/timer/RunningTimer';
import { setTimerOnScreen } from '@/components/timer/signals';
import { Clock } from '@/components/timer/TimeLeft';
import {
  signalsAllowed,
  startTimer,
  useIsTimerKnown,
  useTimer,
} from '@/components/timer/timer';
import { InviteDialog } from '@/components/together/InviteDialog';
import { Invitations } from '@/components/together/Invitations';
import {
  endForBoth,
  goOnForBoth,
  say,
  startTogether,
  togglePauseForBoth,
  useNews,
  useTogether,
  waitForFriend,
} from '@/components/together/session';
import { TogetherCard } from '@/components/together/TogetherCard';
import { Notice } from '@/components/ui/Notice';
import { Page } from '@/components/ui/Page';
import { Choices } from '@/components/ui/Row';
import { useStillness } from '@/components/ui/useStillness';
import { askToNotify } from '@/components/usePushNotifications';

const SAND_CLOCK = require('../assets/animations/Loading sand clock.json');

/** The timer: alone, with a friend, or just for trying it. */
export default function Pomodoro() {
  const params = useLocalSearchParams();
  const isFocused = useIsFocused();
  const { stage, user } = useSession();
  const timer = useTimer();
  const isKnown = useIsTimerKnown();
  const together = useTogether();
  const news = useNews();
  const { plan, change, toggle } = usePlan();
  const [isPlanning, setIsPlanning] = useState(false);

  // While this is on screen, it says itself when a phase ends.
  useFocusEffect(
    useCallback(() => {
      setTimerOnScreen(true);
      return () => setTimerOnScreen(false);
    }, []),
  );

  const isTogether = together?.stage === 'running';
  // Only a confirmed address can be invited, so nothing waits before that.
  const canBeInvited =
    stage === 'ready' &&
    user?.emailVerified &&
    (!together || together.stage === 'waiting');

  return (
    <>
      <Page
        tag="Focus Method"
        title="Pomodoro"
        accent="flow."
        about="Stay focused, stay productive. Work in rhythms."
      >
        <View style={styles.content}>
          {news && (
            <Notice kind={news.isBad ? 'bad' : 'calm'}>{news.text}</Notice>
          )}
          {canBeInvited && isFocused && (
            <Invitations
              user={user}
              opened={typeof params.invite === 'string' ? params.invite : null}
              isBusy={timer !== null}
            />
          )}
          {together && (
            <TogetherCard together={together}>
              {/* Somebody who began alone while they waited. */}
              {timer &&
                together.stage === 'ready' &&
                together.role === 'host' && (
                  <StartButton
                    title="Start together"
                    onPress={() => startTogether(timer.length)}
                  />
                )}
            </TogetherCard>
          )}
          {/* What it shows is not certain for the first moments. */}
          {!isKnown ? null : timer ? (
            <RunningTimer
              timer={timer}
              isTogether={isTogether}
              onPause={togglePauseForBoth}
              onNext={goOnForBoth}
              onEnd={endForBoth}
            />
          ) : (
            <Beginning />
          )}
        </View>
        <PlanCard
          steps={plan.steps}
          onToggle={toggle}
          onEdit={() => setIsPlanning(true)}
          isRunning={timer !== null}
        />
        {timer && <Illustration timer={timer} />}
      </Page>
      <PlanDialog
        isOpen={isPlanning}
        notes={plan.notes}
        onClose={(changed) => {
          setIsPlanning(false);
          change(changed);
        }}
      />
    </>
  );
}

/** Before the timer runs: how long, alone or with a friend. */
function Beginning() {
  const { colors } = useTheme();
  const { user } = useSession();
  const { focusMinutes } = useSettings();
  const together = useTogether();
  const isStill = useStillness();
  const [picked, setPicked] = useState<Length | null>(null);
  const [isInviting, setIsInviting] = useState(false);
  const length = picked ?? focusMinutes;

  const start = () => {
    if (together?.stage === 'ready') return startTogether(length);
    say(null);
    startTimer(length);
    // The first timer is when a signal at its end makes sense.
    void askToNotify().then((isAllowed) => {
      if (isAllowed) signalsAllowed();
    });
  };

  const isGuestWaiting =
    together?.stage === 'ready' && together.role === 'guest';
  return (
    <>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.cardBorder },
        ]}
      >
        <View style={styles.clock}>
          <Clock seconds={length * 60} />
          <LottieView
            source={SAND_CLOCK}
            autoPlay={!isStill}
            loop
            progress={isStill ? 0.4 : undefined}
            style={styles.sand}
          />
        </View>
        <Choices<Length>
          label="Length of a session"
          options={[
            { value: 25, title: '25 min', about: '5 min break' },
            { value: 50, title: '50 min', about: '10 min break' },
          ]}
          value={length}
          onChange={setPicked}
        />
      </View>
      {!isGuestWaiting && (
        <StartButton
          title={together?.stage === 'ready' ? 'Start together' : 'Start Timer'}
          onPress={start}
        />
      )}
      {!together && (
        <OrganicCard
          title="Invite a Friend"
          onPress={() =>
            withAccount('Studying with a friend', () => setIsInviting(true))
          }
          color={colors.blue}
          height={56}
          borderRadius={20}
          fontSize={17}
          showArrow={false}
          icon={
            <MaterialCommunityIcons
              name="account-multiple-plus"
              size={20}
              color={colors.text}
            />
          }
        />
      )}
      <InviteDialog
        isOpen={isInviting}
        user={user}
        onClose={() => setIsInviting(false)}
        onInvited={(id, email) => {
          setIsInviting(false);
          waitForFriend(id, email);
        }}
      />
    </>
  );
}

function StartButton({
  title,
  onPress,
}: {
  title: string;
  onPress: () => void;
}) {
  const { isDark, colors } = useTheme();
  const onButton = isDark ? colors.text : organicTheme.bone;
  return (
    <OrganicCard
      title={title}
      onPress={onPress}
      color={isDark ? '#4A5568' : organicTheme.charcoal}
      textColor={onButton}
      height={56}
      borderRadius={20}
      fontSize={17}
      showArrow={false}
      icon={<AntDesign name="hourglass" size={18} color={onButton} />}
    />
  );
}

const styles = StyleSheet.create({
  content: { marginTop: 20, gap: 14 },
  card: {
    borderWidth: 1,
    borderRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 16,
    gap: 10,
  },
  clock: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  sand: { width: 52, height: 52 },
});
