import { useState } from 'react';
import { Keyboard, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useTheme } from '../ThemeContext';
import { Button } from '../ui/Button';
import { Notice } from '../ui/Notice';
import { ProgressLine } from '../ui/ProgressLine';
import { TextField } from '../ui/TextField';
import { ReportLink } from './Report';
import { check, drop, give, type Recall } from './session';

type Step = (change: (recall: Recall, now: number) => Recall) => void;

/** One question at a time: answer it from memory, then compare. */
export function Quiz({ recall, onStep }: { recall: Recall; onStep: Step }) {
  const { questions, tries, queue, given, isOld } = recall;
  const place = queue[0];
  const isAgain = tries[place].length > 0;
  const left = queue.length;
  const done = tries.filter((all) => all.length > 0).length;

  return (
    <View style={styles.content}>
      {isOld && (
        <Notice kind="calm">
          These are the questions from last time, because we could not make new
          ones.
        </Notice>
      )}
      <ProgressLine
        text={
          isAgain
            ? `Once more: ${left} ${left === 1 ? 'question' : 'questions'} left`
            : `Question ${done + 1} of ${done + left}`
        }
        share={isAgain ? 1 : done / (done + left)}
      />
      {given ? (
        <Compare
          key={`${place}-${tries[place].length}`}
          question={questions[place]}
          text={given.text}
          onDone={(had) => onStep((now, at) => check(now, had, at))}
          onDrop={() => onStep(drop)}
        />
      ) : (
        <Ask
          key={`${place}-${tries[place].length}`}
          question={questions[place].question}
          onGive={(text) => onStep((now, at) => give(now, text, at))}
        />
      )}
    </View>
  );
}

function Ask({
  question,
  onGive,
}: {
  question: string;
  onGive: (text: string | null) => void;
}) {
  const [text, setText] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const answer = () => {
    if (!text.trim())
      return setProblem('Write what you remember, or tap “I don’t know”.');
    Keyboard.dismiss();
    onGive(text);
  };
  return (
    <>
      <Animated.View entering={FadeIn.duration(200)}>
        <Panel label="Question" text={question} isLarge />
      </Animated.View>
      <TextField
        label="Your answer, from memory"
        value={text}
        onChangeText={(changed) => {
          setText(changed);
          setProblem(null);
        }}
        problem={problem}
        multiline
        maxLength={2000}
      />
      <Button title="Show the right answer" onPress={answer} />
      <Button
        kind="link"
        title="I don’t know"
        onPress={() => {
          Keyboard.dismiss();
          onGive(null);
        }}
      />
    </>
  );
}

function Compare({
  question: { question, answer, points },
  text,
  onDone,
  onDrop,
}: {
  question: Recall['questions'][number];
  text: string | null;
  onDone: (had: boolean[]) => void;
  onDrop: () => void;
}) {
  const { colors } = useTheme();
  const [had, setHad] = useState(() => points.map(() => false));
  const isAll = had.every(Boolean);
  const toggle = (place: number) =>
    setHad((all) => all.map((one, at) => (at === place ? !one : one)));

  return (
    <>
      <Panel label="Question" text={question} />
      {text !== null && <Panel label="You said" text={text} />}
      <Animated.View entering={FadeIn.duration(250)}>
        <Panel label="The answer" text={answer} isLarge tone="green" />
      </Animated.View>
      {text !== null && (
        <View>
          <Text style={[styles.ask, { color: colors.text }]}>
            Which of this did you have?
          </Text>
          {points.map((point, place) => (
            <Pressable
              key={place}
              onPress={() => toggle(place)}
              accessibilityRole="checkbox"
              accessibilityLabel={point}
              accessibilityState={{ checked: had[place] }}
              style={({ pressed }) => [styles.point, pressed && styles.pressed]}
            >
              <Ionicons
                name={had[place] ? 'checkmark-circle' : 'ellipse-outline'}
                size={24}
                color={had[place] ? colors.successText : colors.text}
              />
              <Text style={[styles.pointText, { color: colors.text }]}>
                {point}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
      <Button
        title={
          text === null || !had.some(Boolean)
            ? 'Next, I missed it'
            : isAll
              ? 'Next, I knew it'
              : 'Next, I had a part'
        }
        onPress={() => onDone(had)}
      />
      <ReportLink
        title="Something is wrong with this question"
        place="quiz"
        content={`${question}\n${answer}\n${points.join('\n')}`}
        onReported={onDrop}
      />
    </>
  );
}

function Panel({
  label,
  text,
  isLarge = false,
  tone,
}: {
  label: string;
  text: string;
  isLarge?: boolean;
  tone?: 'green';
}) {
  const { colors } = useTheme();
  return (
    <View
      accessible
      style={[
        styles.panel,
        {
          backgroundColor: tone ? colors.green : colors.card,
          borderColor: colors.cardBorder,
        },
      ]}
    >
      <Text style={[styles.label, { color: colors.textSecondary }]}>
        {label}
      </Text>
      <Text
        style={[styles.text, isLarge && styles.large, { color: colors.text }]}
      >
        {text}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { marginTop: 14, gap: 12 },
  panel: {
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 14,
    gap: 4,
  },
  label: { fontFamily: 'Lato_400Regular', fontSize: 14, lineHeight: 19 },
  text: { fontFamily: 'Lato_400Regular', fontSize: 16, lineHeight: 23 },
  large: { fontSize: 18, lineHeight: 27 },
  ask: {
    fontFamily: 'Lato_400Regular',
    fontSize: 15,
    lineHeight: 21,
    marginTop: 4,
  },
  point: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 6,
  },
  pressed: { opacity: 0.6 },
  pointText: {
    flex: 1,
    fontFamily: 'Lato_400Regular',
    fontSize: 16,
    lineHeight: 23,
  },
});
