import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../ThemeContext';
import { Button } from '../ui/Button';
import { Section } from '../ui/Page';
import { Choices, FoldRow } from '../ui/Row';
import { TextField } from '../ui/TextField';
import type { Wish } from './useRecall';

const ABOUT = `Reading something again feels like learning, but trying to remember it works better. So you answer first, from memory, also when you are not sure. Then you see the right answer and compare.

What you miss comes back at the end, and as a flashcard on another day.`;

const LEVELS = ['Easy', 'Medium', 'Hard', 'Expert'];

/** What to study, and how much of it. */
export function Start({
  topic: wanted,
  onStart,
}: {
  /** What was planned in the calendar. */
  topic?: string;
  onStart: (wish: Wish) => Promise<string | null>;
}) {
  const { colors } = useTheme();
  const [topic, setTopic] = useState(wanted ?? '');
  const [notes, setNotes] = useState('');
  const [hasNotes, setHasNotes] = useState(false);
  const [questions, setQuestions] = useState(5);
  const [difficulty, setDifficulty] = useState('Medium');
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const [isTopicMissing, setIsTopicMissing] = useState(false);

  const start = async () => {
    if (isBusy) return;
    setIsTopicMissing(!topic.trim());
    if (!topic.trim()) return setProblem('Enter a topic first.');
    setProblem(null);
    setIsBusy(true);
    const wrong = await onStart({
      topic,
      questions,
      difficulty,
      notes: hasNotes ? notes : '',
    });
    setProblem(wrong);
    setIsBusy(false);
  };

  const label = [styles.label, { color: colors.text }];
  return (
    <>
      <View style={styles.form}>
        <TextField
          label="Topic"
          placeholder="Photosynthesis"
          icon="pencil"
          value={topic}
          onChangeText={(text) => {
            setTopic(text);
            setProblem(null);
          }}
          problem={problem}
          isWrong={isTopicMissing && !!problem}
          editable={!isBusy}
          maxLength={100}
          returnKeyType="done"
        />
        {hasNotes ? (
          <TextField
            label="Your notes"
            placeholder="Paste or write them here"
            value={notes}
            onChangeText={setNotes}
            editable={!isBusy}
            multiline
            maxLength={20_000}
          />
        ) : (
          <Button
            kind="link"
            title="Ask me about my own notes"
            onPress={() => setHasNotes(true)}
          />
        )}
        <Text style={label}>How many questions</Text>
        <Choices
          label="How many questions"
          options={[5, 10, 20].map((value) => ({ value, title: `${value}` }))}
          value={questions}
          onChange={setQuestions}
        />
        <Text style={label}>How hard</Text>
        <Choices
          label="How hard"
          options={LEVELS.map((value) => ({ value, title: value }))}
          value={difficulty}
          onChange={setDifficulty}
        />
        <View style={styles.start}>
          <Button
            title={isBusy ? 'Writing your questions…' : 'Start'}
            onPress={() => void start()}
            isBusy={isBusy}
          />
        </View>
        <Text style={[styles.small, { color: colors.textSecondary }]}>
          Google&apos;s AI (Gemini) gets your topic
          {hasNotes ? ' and your notes' : ''} and writes the questions. It can
          be wrong.
        </Text>
      </View>
      <Section title="Good to know">
        <FoldRow
          icon={
            <Ionicons name="information-circle" size={20} color={colors.text} />
          }
          title="What is Active Recall?"
          more={ABOUT}
        />
      </Section>
    </>
  );
}

const styles = StyleSheet.create({
  form: { marginTop: 20, gap: 8 },
  label: {
    fontFamily: 'Lato_400Regular',
    fontSize: 15,
    lineHeight: 20,
    marginTop: 8,
  },
  start: { marginTop: 14 },
  small: {
    fontFamily: 'Lato_400Regular',
    fontSize: 14,
    lineHeight: 19,
    textAlign: 'center',
  },
});
