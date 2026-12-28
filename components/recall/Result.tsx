import { StyleSheet, Text, View } from 'react-native';
import {
  Feather,
  FontAwesome,
  Ionicons,
  MaterialCommunityIcons,
} from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { useTheme } from '../ThemeContext';
import { BigButton } from '../ui/BigButton';
import { Button } from '../ui/Button';
import { Section } from '../ui/Page';
import { FoldRow, LinkRow } from '../ui/Row';
import { Scores } from './Explain';
import { ReportLink } from './Report';
import {
  again,
  knownAtOnce,
  missedAtFirst,
  stillMissed,
  type Recall,
} from './session';

/** How it went, and what to do with what was missed. */
export function Result({
  recall,
  onStep,
  onKeep,
  onExplain,
  onEnd,
}: {
  recall: Recall;
  onStep: (change: (recall: Recall, now: number) => Recall) => void;
  onKeep: () => void;
  onExplain: () => void;
  onEnd: () => void;
}) {
  const { colors } = useTheme();
  const router = useRouter();
  const { questions, scores, keptIn, summary } = recall;
  const known = knownAtOnce(recall);
  const missed = missedAtFirst(recall);
  const open = stillMissed(recall);
  const all = known.length + missed.length;

  const icon = (name: 'cards-outline') => (
    <MaterialCommunityIcons name={name} size={20} color={colors.text} />
  );
  return (
    <>
      <View style={styles.content}>
        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.cardBorder },
          ]}
        >
          <Text
            accessibilityRole="header"
            style={[styles.title, { color: colors.text }]}
          >
            {all === 0
              ? 'No questions left'
              : `${known.length} of ${all} from memory`}
          </Text>
          {all > 0 && (
            <Text style={[styles.text, { color: colors.text }]}>
              {missed.length === 0
                ? 'You knew all of it.'
                : 'Trying is what makes it stick, also when it did not work yet.'}
            </Text>
          )}
        </View>
        {open.length > 0 && (
          <BigButton
            title={`Try the missed ${open.length === 1 ? 'one' : open.length} again`}
            onPress={() => onStep(again)}
            icon={(color) => <Feather name="repeat" size={18} color={color} />}
          />
        )}
        {missed.length > 0 &&
          (keptIn ? (
            <LinkRow
              icon={icon('cards-outline')}
              title="Kept as flashcards"
              about="They come back tomorrow in Spaced Repetition"
              onPress={() =>
                router.push({
                  pathname: '/spacedRepetitionBlock',
                  params: { blockId: keptIn },
                })
              }
            />
          ) : (
            <BigButton
              title={`Keep ${missed.length === 1 ? 'it as a flashcard' : `${missed.length} as flashcards`}`}
              tone="blue"
              onPress={onKeep}
              icon={(color) => (
                <MaterialCommunityIcons
                  name="cards-outline"
                  size={20}
                  color={color}
                />
              )}
            />
          ))}
      </View>

      {scores && (
        <Section title="Your explanation">
          <Scores scores={scores} />
          {scores.toImprove !== '' && (
            <ReportLink
              title="Something is wrong with this"
              place="grade"
              content={scores.toImprove}
            />
          )}
        </Section>
      )}

      {all > 0 && (
        <Section title="Questions">
          {[...missed, ...known].map((place) => (
            <FoldRow
              key={place}
              icon={
                <Ionicons
                  name={known.includes(place) ? 'checkmark' : 'refresh'}
                  size={20}
                  color={colors.text}
                />
              }
              title={questions[place].question}
              more={questions[place].answer}
            />
          ))}
        </Section>
      )}

      <Section title="More about it">
        <LinkRow
          icon={<FontAwesome name="microphone" size={18} color={colors.text} />}
          title={scores ? 'Explain it once more' : 'Explain it out loud'}
          about="One minute, in your own words. The AI grades it."
          onPress={onExplain}
        />
        <FoldRow
          icon={
            <MaterialCommunityIcons
              name="file-document"
              size={18}
              color={colors.text}
            />
          }
          title="Read the summary"
          more={summary}
        />
      </Section>
      <View style={styles.end}>
        <Button title="Another topic" onPress={onEnd} />
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  content: { marginTop: 14, gap: 14 },
  card: {
    borderWidth: 1,
    borderRadius: 24,
    padding: 20,
    alignItems: 'center',
    gap: 6,
  },
  title: {
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    fontSize: 26,
    includeFontPadding: false,
    fontVariant: ['lining-nums'],
    textAlign: 'center',
  },
  text: {
    fontFamily: 'Lato_400Regular',
    fontSize: 16,
    lineHeight: 23,
    textAlign: 'center',
  },
  end: { marginTop: 24 },
});
