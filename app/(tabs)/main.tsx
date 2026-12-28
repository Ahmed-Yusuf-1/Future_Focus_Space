import { useCallback, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { useFocusEffect } from 'expo-router/react-navigation';
import {
  AntDesign,
  MaterialCommunityIcons,
  MaterialIcons,
} from '@expo/vector-icons';
import { countDueCards } from '@/components/data/decks';
import { useDeepLook } from '@/components/deepWork/SessionCard';
import { ChangingWord, HERO_SCALE } from '@/components/home/ChangingWord';
import { OrganicCard } from '@/components/OrganicCard';
import { useSessionUser } from '@/components/session/session';
import { useTheme } from '@/components/ThemeContext';
import { isDeep } from '@/components/timer/clock';
import { describeTimer } from '@/components/timer/describe';
import { useMinutesLeft, useTimer } from '@/components/timer/timer';
import { Page, Section } from '@/components/ui/Page';
import { useNavigationGuard } from '@/components/useNavigationGuard';

/** The start of the app: a welcome, and the ways to study. */
export default function Home() {
  const router = useRouter();
  const goOnce = useNavigationGuard();
  const { colors } = useTheme();
  const dueCards = useDueCount();
  const open = (screen: Href) => () => goOnce(() => router.push(screen));

  return (
    <Page
      tag={<Welcome />}
      hero={<Hero />}
      about="A collection of learning and productivity techniques to help you optimize the way you learn."
    >
      <Section title="Methods">
        <OrganicCard
          title="Active Recall"
          subtitle="Strengthen memory through active retrieval."
          color={colors.green}
          height={120}
          paddingVertical={13}
          onPress={open('/activeRecall')}
          icon={
            <MaterialCommunityIcons
              name="brain"
              size={22}
              color={colors.text}
            />
          }
        />
        <PomodoroCard onPress={open('/pomodoro')} />
        <OrganicCard
          title="Spaced Repetition"
          subtitle={
            dueCards > 0
              ? `${dueCards} ${dueCards === 1 ? 'card is' : 'cards are'} ready for review.`
              : 'The science of long-term retention.'
          }
          color={colors.blue}
          height={120}
          paddingVertical={13}
          onPress={open('/spacedRepetition')}
          icon={<MaterialIcons name="repeat" size={20} color={colors.text} />}
        />
        <DeepWorkCard onPress={open('/deepWork')} />
      </Section>
    </Page>
  );
}

function Welcome() {
  const user = useSessionUser();
  const name = user?.displayName?.trim().split(/\s+/)[0];
  const isNew = user?.createdAt === user?.lastSignInAt;
  // An account without a name simply gets a shorter welcome.
  return (
    <>
      {isNew ? 'Welcome' : 'Welcome back'}
      {name ? ' ' : ''}
      {name && <Text style={styles.name}>{name}</Text>}
    </>
  );
}

function Hero() {
  const { colors } = useTheme();
  const color = { color: colors.text };
  return (
    <View
      accessible
      accessibilityRole="header"
      accessibilityLabel="Your space to let your mind flow and grow"
    >
      <Text maxFontSizeMultiplier={HERO_SCALE} style={[styles.first, color]}>
        Your Space
      </Text>
      <View style={styles.second}>
        <Text maxFontSizeMultiplier={HERO_SCALE} style={[styles.italic, color]}>
          {'to let your mind '}
        </Text>
        <ChangingWord color={colors.text} />
      </View>
    </View>
  );
}

/** Shows the timer while it runs, so that nobody has to open it to look. */
function PomodoroCard({ onPress }: { onPress: () => void }) {
  const { colors } = useTheme();
  const timer = useTimer();
  const minutes = useMinutesLeft();
  return (
    <OrganicCard
      title="Pomodoro Flow"
      subtitle={
        timer && !isDeep(timer)
          ? describeTimer(timer, minutes)
          : 'Balanced cycles of focus and rest.'
      }
      color={colors.beige}
      height={120}
      paddingVertical={13}
      onPress={onPress}
      icon={<AntDesign name="hourglass" size={20} color={colors.text} />}
    />
  );
}

function DeepWorkCard({ onPress }: { onPress: () => void }) {
  const { back, text } = useDeepLook();
  const timer = useTimer();
  const minutes = useMinutesLeft();
  return (
    <OrganicCard
      title="Deep Work"
      subtitle={
        timer && isDeep(timer)
          ? describeTimer(timer, minutes)
          : 'One thing, for a long time.'
      }
      color={back}
      textColor={text}
      height={120}
      paddingVertical={13}
      onPress={onPress}
      icon={<MaterialIcons name="waves" size={20} color={text} />}
    />
  );
}

/** How many flashcards wait, counted again each time Home is shown. */
function useDueCount() {
  const [count, setCount] = useState(0);
  useFocusEffect(
    useCallback(() => {
      let isHere = true;
      countDueCards()
        .then((due) => isHere && setCount(due))
        .catch((error) => console.warn('Could not count the cards', error));
      return () => {
        isHere = false;
      };
    }, []),
  );
  return count;
}

const styles = StyleSheet.create({
  name: { textDecorationLine: 'underline' },
  first: {
    fontFamily: 'PlayfairDisplay_400Regular',
    fontSize: 35,
    lineHeight: 45,
  },
  second: { flexDirection: 'row', flexWrap: 'wrap' },
  italic: {
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    fontSize: 40,
    lineHeight: 52,
  },
});
