import { useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';
import { planFocusSessions } from '../server/calls';
import { explainServerProblem } from '../server/serverProblem';
import { getSession } from '../session/session';
import { withAccount } from '../session/withAccount';
import { useTheme } from '../ThemeContext';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Notice } from '../ui/Notice';
import { stepsFrom, toSteps, type Plan } from './plan';

const LINE = 28;
const LINES = 9;
const PADDING = 12;

/** A sheet to write on. The list is used as it is, or AI makes a plan of it. */
export function PlanDialog({
  isOpen,
  notes: saved,
  onClose,
}: {
  isOpen: boolean;
  notes: string;
  /** Always with the notes, so that nothing that was written is lost. */
  onClose: (changed: Partial<Plan>) => void;
}) {
  const { colors, isDark } = useTheme();
  const [notes, setNotes] = useState(saved);
  const [problem, setProblem] = useState<string | null>(null);
  const [isPlanning, setIsPlanning] = useState(false);

  // Opened again: begins with what was saved last.
  const [wasOpen, setWasOpen] = useState(isOpen);
  if (wasOpen !== isOpen) {
    setWasOpen(isOpen);
    if (isOpen) {
      setNotes(saved);
      setProblem(null);
    }
  }

  const close = () => {
    if (!isPlanning) onClose({ notes });
  };
  const useList = () =>
    onClose({ notes, steps: stepsFrom(notes), isFromAi: false });

  const planWithAi = async () => {
    if (getSession().stage !== 'ready') {
      // The question about an account opens a page, which this would cover.
      close();
      withAccount('Planning with AI', () => {});
      return;
    }
    setProblem(null);
    setIsPlanning(true);
    try {
      const { steps } = await planFocusSessions({ notes: notes.trim() });
      onClose({ notes, steps: toSteps(steps), isFromAi: true });
    } catch (error) {
      setProblem(
        explainServerProblem(
          error,
          'Could not make a plan right now. Please try again, or use your list as it is.',
        ),
      );
    } finally {
      setIsPlanning(false);
    }
  };

  const isEmpty = !notes.trim();
  return (
    <Dialog
      isOpen={isOpen}
      onClose={close}
      title="Your to-do list"
      actions={
        <>
          <Button
            title="Use my list"
            onPress={useList}
            isDisabled={isEmpty || isPlanning}
            accessibilityHint="Makes one step of each line"
          />
          <Button
            kind="plain"
            title={isPlanning ? 'Planning…' : 'Plan it with AI'}
            onPress={() => void planWithAi()}
            isDisabled={isEmpty}
            isBusy={isPlanning}
          />
        </>
      }
    >
      <Text style={[styles.text, { color: colors.text }]}>
        What are you working on? One task on each line.
      </Text>
      <View
        style={[
          styles.sheet,
          {
            borderColor: colors.fieldBorder,
            backgroundColor: isDark ? '#23272D' : '#FBFAF6',
          },
        ]}
      >
        <Rules />
        <TextInput
          value={notes}
          onChangeText={setNotes}
          editable={!isPlanning}
          multiline
          maxLength={5000}
          accessibilityLabel="Your to-do list"
          placeholder="Read chapter 4"
          placeholderTextColor={colors.placeholder}
          selectionColor={isDark ? '#8FAFC4' : '#6F8F9F'}
          cursorColor={colors.charcoal}
          textAlignVertical="top"
          style={[styles.input, { color: colors.text }]}
        />
      </View>
      {problem && <Notice kind="bad">{problem}</Notice>}
      <Text style={[styles.small, { color: colors.textSecondary }]}>
        If you plan it with AI, this list goes to Google&apos;s Gemini.
      </Text>
    </Dialog>
  );
}

/** The lines of the paper, wherever the lines of the text really are. */
function Rules() {
  const { colors } = useTheme();
  const [line, setLine] = useState(0);
  const [sheet, setSheet] = useState(0);
  const count = line > 0 ? Math.floor((sheet - PADDING) / line) : 0;
  return (
    <View
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
      onLayout={(event) => setSheet(event.nativeEvent.layout.height)}
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
    >
      <Text
        style={[styles.input, styles.sample]}
        onLayout={(event) => setLine(event.nativeEvent.layout.height)}
      >
        x
      </Text>
      {Array.from({ length: count }, (_, place) => (
        <View
          key={place}
          style={[
            styles.rule,
            {
              top: PADDING + (place + 1) * line - 2,
              backgroundColor: colors.cardBorder,
            },
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  text: { fontFamily: 'Lato_400Regular', fontSize: 16, lineHeight: 23 },
  small: { fontFamily: 'Lato_400Regular', fontSize: 14, lineHeight: 19 },
  sheet: { borderWidth: 1.5, borderRadius: 16, paddingHorizontal: 14 },
  rule: { position: 'absolute', left: 14, right: 14, height: 1 },
  sample: {
    position: 'absolute',
    opacity: 0,
    minHeight: 0,
    paddingVertical: 0,
  },
  input: {
    minHeight: LINE * LINES,
    paddingVertical: PADDING,
    fontFamily: 'Lato_400Regular',
    fontSize: 16,
    lineHeight: LINE,
  },
});
