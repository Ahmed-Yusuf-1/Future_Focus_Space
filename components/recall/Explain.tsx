import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { gradeExplanation, type RecallScores } from '../server/calls';
import { explainServerProblem } from '../server/serverProblem';
import { useTheme } from '../ThemeContext';
import { BigButton } from '../ui/BigButton';
import { Button } from '../ui/Button';
import { Notice } from '../ui/Notice';
import type { Recall } from './session';
import { useRecorder } from './useRecorder';

const SECONDS = 60;

/** Explaining the topic out loud, which the AI then grades. */
export function Explain({
  recall,
  onScores,
  onClose,
}: {
  recall: Recall;
  onScores: (scores: RecallScores) => void;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  const [problem, setProblem] = useState<string | null>(null);
  const [isGrading, setIsGrading] = useState(false);
  // Kept until it has been graded, so that a lost connection does not cost it.
  const [audio, setAudio] = useState<string | null>(null);

  const grade = async (recorded: string | null) => {
    setAudio(recorded);
    if (!recorded)
      return setProblem('The recording did not work. Please record it again.');
    setProblem(null);
    setIsGrading(true);
    try {
      const scores = await gradeExplanation({
        topic: recall.topic,
        quiz: recall.questions.map(({ question }, place) => ({
          question,
          answer: recall.tries[place][0]?.text ?? '',
        })),
        weaknesses: recall.weaknesses,
        audio: recorded,
      });
      onScores(scores);
    } catch (error) {
      setProblem(
        explainServerProblem(
          error,
          'We could not grade this. Please try again.',
        ),
      );
    } finally {
      setIsGrading(false);
    }
  };
  const recorder = useRecorder({
    seconds: SECONDS,
    onDone: (recorded) => void grade(recorded),
    onLeft: () =>
      setProblem('The recording was thrown away, because you left.'),
  });
  const record = async () => {
    setAudio(null);
    setProblem(await recorder.start());
  };

  const text = [styles.text, { color: colors.text }];
  return (
    <View style={styles.content}>
      <View
        style={[
          styles.card,
          { backgroundColor: colors.card, borderColor: colors.cardBorder },
        ]}
      >
        <View
          style={[styles.microphone, { backgroundColor: colors.iconBadge }]}
        >
          <FontAwesome
            name="microphone"
            size={36}
            color={recorder.isRecording ? '#D9534F' : colors.text}
          />
        </View>
        {recorder.isRecording ? (
          <>
            <Text
              accessibilityRole="timer"
              accessibilityLabel={`${recorder.secondsLeft} seconds left`}
              style={[styles.seconds, { color: colors.text }]}
            >
              {recorder.secondsLeft}
            </Text>
            <Text style={text}>Recording. Explain it as if to a friend.</Text>
          </>
        ) : isGrading ? (
          <>
            <ActivityIndicator color={colors.text} />
            <Text style={text} accessibilityLiveRegion="polite">
              Listening to your explanation…
            </Text>
          </>
        ) : (
          <>
            <Text style={text}>
              Explain “{recall.topic}” out loud, in your own words. You have a
              minute.
            </Text>
            {recall.weaknesses.length > 0 && (
              <Text style={text}>
                Try to include: {recall.weaknesses.join(', ')}.
              </Text>
            )}
          </>
        )}
      </View>
      {problem && <Notice kind="bad">{problem}</Notice>}
      {recorder.isRecording ? (
        <BigButton
          title="Stop and grade"
          onPress={() => void recorder.stop()}
        />
      ) : (
        !isGrading && (
          <>
            {audio ? (
              <>
                <BigButton
                  title="Grade it again"
                  onPress={() => void grade(audio)}
                />
                <Button
                  kind="plain"
                  title="Record again"
                  onPress={() => void record()}
                />
              </>
            ) : (
              <BigButton
                title="Start recording"
                onPress={() => void record()}
              />
            )}
            <Button kind="link" title="Back to the result" onPress={onClose} />
            <Text style={[styles.small, { color: colors.textSecondary }]}>
              Google&apos;s AI (Gemini) gets your recording and your answers to
              grade them. Focus Space does not keep the recording.
            </Text>
          </>
        )
      )}
    </View>
  );
}

const PARTS = [
  { key: 'quizscore', name: 'Quiz answers' },
  { key: 'clarity', name: 'Clarity' },
  { key: 'keywords', name: 'Key words' },
  { key: 'detail', name: 'Detail' },
] as const;

/** How the explanation was. */
export function Scores({ scores }: { scores: RecallScores }) {
  const { colors } = useTheme();
  const text = [styles.left, { color: colors.text }];
  return (
    <View
      style={[
        styles.card,
        styles.scores,
        { backgroundColor: colors.card, borderColor: colors.cardBorder },
      ]}
    >
      {PARTS.map(({ key, name }) => (
        <View
          key={key}
          accessible
          accessibilityLabel={`${name}: ${scores[key]} of 10`}
        >
          <View style={styles.score}>
            <Text style={text}>{name}</Text>
            <Text style={text}>{scores[key]} / 10</Text>
          </View>
          <View style={[styles.line, { backgroundColor: colors.progressBg }]}>
            <View
              style={[
                styles.reached,
                {
                  backgroundColor: colors.charcoal,
                  transform: [{ scaleX: scores[key] / 10 }],
                },
              ]}
            />
          </View>
        </View>
      ))}
      {scores.toImprove !== '' && <Text style={text}>{scores.toImprove}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  content: { marginTop: 14, gap: 14 },
  card: {
    borderWidth: 1,
    borderRadius: 24,
    padding: 22,
    alignItems: 'center',
    gap: 12,
  },
  scores: { alignItems: 'stretch', gap: 14 },
  microphone: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seconds: {
    fontFamily: 'PlayfairDisplay_400Regular',
    fontSize: 56,
    lineHeight: 72,
    fontVariant: ['lining-nums'],
  },
  text: {
    fontFamily: 'Lato_400Regular',
    fontSize: 16,
    lineHeight: 23,
    textAlign: 'center',
  },
  left: { fontFamily: 'Lato_400Regular', fontSize: 16, lineHeight: 23 },
  small: {
    fontFamily: 'Lato_400Regular',
    fontSize: 14,
    lineHeight: 19,
    textAlign: 'center',
  },
  score: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  line: { height: 6, borderRadius: 3, overflow: 'hidden' },
  reached: { flex: 1, borderRadius: 3, transformOrigin: 'left' },
});
