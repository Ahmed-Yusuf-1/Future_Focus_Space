import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import Animated, { ZoomIn } from 'react-native-reanimated';
import { CardDialog } from '@/components/cards/CardDialog';
import { Flashcard, useCardMoves } from '@/components/cards/Flashcard';
import { RatingButtons } from '@/components/cards/RatingButtons';
import type { Sitting } from '@/components/cards/review';
import { useReview } from '@/components/cards/useReview';
import { CouldNotRead } from '@/components/data/CouldNotRead';
import { readDecks } from '@/components/data/decks';
import { useReading } from '@/components/data/useReading';
import { Rating, whenDue, type Grade } from '@/components/fsrsService';
import { useTheme } from '@/components/ThemeContext';
import { BigButton } from '@/components/ui/BigButton';
import { Button } from '@/components/ui/Button';
import { Page } from '@/components/ui/Page';

/** Going through the cards that are due, from one block or from all. */
export default function Review() {
  const params = useLocalSearchParams();
  const blockId = typeof params.blockId === 'string' ? params.blockId : null;
  const { colors } = useTheme();
  const review = useReview(blockId);
  const { status, sitting, card } = review;

  return (
    <Page tag="Review" title="What do you" accent="remember?">
      <View style={styles.content}>
        {status === 'failed' ? (
          <CouldNotRead
            what="Your cards"
            onRetry={() => void review.reload()}
          />
        ) : status === 'loading' ? (
          <ActivityIndicator size="large" color={colors.text} />
        ) : (
          <>
            <Progress sitting={sitting} />
            {card ? (
              <Table review={review} />
            ) : (
              <Finished sitting={sitting} blockId={blockId} />
            )}
            {review.canUndo && !review.outcomes && (
              <Button
                kind="link"
                title="Undo the last answer"
                onPress={review.undo}
              />
            )}
          </>
        )}
      </View>
    </Page>
  );
}

/** The card, and what can be done with it. */
function Table({ review }: { review: ReturnType<typeof useReview> }) {
  const { card, outcomes, sitting, step, seenAt } = review;
  const [isEditing, setIsEditing] = useState(false);
  const canSkip = sitting.cards.length > 1;
  const { skip } = review;
  const { leave, style, handlers } = useCardMoves(step, canSkip ? skip : null);
  if (!card) return null;

  const answer = (grade: Grade) => {
    Haptics.selectionAsync().catch(() => {});
    leave(grade === Rating.Again ? -1 : 1, () => review.answer(grade));
  };

  return (
    <>
      <Animated.View {...handlers} style={style}>
        <Flashcard
          key={step}
          card={card}
          isOpen={outcomes !== null}
          onOpen={review.showAnswer}
        />
      </Animated.View>
      {outcomes ? (
        <RatingButtons outcomes={outcomes} seenAt={seenAt} onAnswer={answer} />
      ) : (
        <BigButton title="Show the answer" onPress={review.showAnswer} />
      )}
      <View style={styles.links}>
        {canSkip && !outcomes && (
          <Button
            kind="link"
            title="Skip for now"
            onPress={() => leave(1, skip)}
            style={styles.link}
          />
        )}
        <Button
          kind="link"
          title="Change the card"
          onPress={() => setIsEditing(true)}
          style={styles.link}
        />
      </View>
      <CardDialog
        isOpen={isEditing}
        card={card}
        onClose={() => setIsEditing(false)}
        onSaved={review.rewrite}
        onDeleted={review.drop}
      />
    </>
  );
}

function Progress({ sitting }: { sitting: Sitting }) {
  const { colors } = useTheme();
  const left = sitting.cards.length;
  const ids = [...sitting.cards, ...sitting.answers].map(({ id }) => id);
  const all = new Set(ids).size;
  if (all === 0) return null;
  return (
    <View>
      <Text style={[styles.left, { color: colors.textSecondary }]}>
        {left === 0 ? 'All done' : `${left} of ${all} left`}
      </Text>
      <View style={[styles.line, { backgroundColor: colors.progressBg }]}>
        <View
          style={[
            styles.done,
            {
              backgroundColor: colors.charcoal,
              transform: [{ scaleX: (all - left) / all }],
            },
          ]}
        />
      </View>
    </View>
  );
}

/** After the last card: how it went, and when to come back. */
function Finished({
  sitting,
  blockId,
}: {
  sitting: Sitting;
  blockId: string | null;
}) {
  const { colors } = useTheme();
  const router = useRouter();
  const read = useCallback(async () => {
    const blocks = await readDecks();
    const due = blocks
      .filter(({ id }) => !blockId || id === blockId)
      .flatMap(({ nextDue }) => nextDue ?? []);
    return due.length ? Math.min(...due) : null;
  }, [blockId]);
  const { value: next, at } = useReading(read);

  const seen = sitting.answers.length;
  const remembered = sitting.answers.filter((one) => one.isRemembered).length;
  return (
    <View
      style={[
        styles.finished,
        { backgroundColor: colors.card, borderColor: colors.cardBorder },
      ]}
    >
      <Animated.View entering={ZoomIn.duration(350)}>
        <Ionicons
          name="checkmark-circle"
          size={64}
          color={colors.successText}
        />
      </Animated.View>
      <Text
        accessibilityRole="header"
        style={[styles.title, { color: colors.text }]}
      >
        {seen > 0 ? 'Done for now' : 'Nothing to review'}
      </Text>
      <Text style={[styles.text, { color: colors.text }]}>
        {seen > 0 &&
          `You remembered ${remembered} of ${seen} ${seen === 1 ? 'card' : 'cards'} right away. `}
        {next
          ? `The next card comes back ${whenDue(next, at)}.`
          : 'Write some cards first.'}
      </Text>
      <Button
        title="Back"
        onPress={() =>
          router.canGoBack()
            ? router.back()
            : router.replace('/spacedRepetition')
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  content: { marginTop: 14, gap: 16 },
  left: {
    fontFamily: 'Lato_400Regular',
    fontSize: 14,
    lineHeight: 19,
    marginBottom: 6,
  },
  line: { height: 6, borderRadius: 3, overflow: 'hidden' },
  done: { flex: 1, borderRadius: 3, transformOrigin: 'left' },
  links: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  link: { alignSelf: 'auto' },
  finished: {
    borderWidth: 1,
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },
  title: {
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    fontSize: 24,
    lineHeight: 32,
  },
  text: {
    fontFamily: 'Lato_400Regular',
    fontSize: 16,
    lineHeight: 23,
    textAlign: 'center',
    marginBottom: 6,
  },
});
