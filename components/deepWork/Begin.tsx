import { useRef, useState } from 'react';
import { Keyboard, Linking, Platform, StyleSheet, View } from 'react-native';
import { Feather, MaterialIcons } from '@expo/vector-icons';
import { useTheme } from '../ThemeContext';
import { DEEP_LENGTHS, type DeepLength } from '../timer/clock';
import { BigButton } from '../ui/BigButton';
import { Section } from '../ui/Page';
import { Choices, LinkRow, Row } from '../ui/Row';
import { TextField, type FieldRef } from '../ui/TextField';
import { dayName } from '../calendar/days';
import { dateKeyOf } from '../data/dates';
import { checkGoal, LONGEST_TEXT, type DeepWork } from './rules';

const SHOWN = 5;

/** Opens the page for "Do not disturb", or the settings when there is none. */
const silencePhone = () =>
  Linking.sendIntent('android.settings.ZEN_MODE_SETTINGS').catch(() =>
    Linking.openSettings().catch(() => {}),
  );

/** Before it begins: one thing, and how long. */
export function Begin({
  state,
  goal: planned,
  onBegin,
  children,
}: {
  state: DeepWork;
  /** What was planned in the calendar. */
  goal?: string;
  onBegin: (goal: string, length: DeepLength) => void;
  /** Goes between the form and what was done before. */
  children?: React.ReactNode;
}) {
  const { colors } = useTheme();
  const field = useRef<FieldRef>(null);
  const [goal, setGoal] = useState(planned ?? state.goal);
  const [length, setLength] = useState(state.length);
  const [problem, setProblem] = useState<string | null>(null);
  const [today] = useState(() => dateKeyOf(new Date()));

  const begin = () => {
    const wrong = checkGoal(goal);
    setProblem(wrong);
    if (wrong) return field.current?.focus();
    Keyboard.dismiss();
    onBegin(goal, length);
  };
  const icon = { size: 20, color: colors.text };
  return (
    <>
      <View style={styles.form}>
        <TextField
          ref={field}
          label="What do you want to get done?"
          placeholder="Write the introduction"
          value={goal}
          onChangeText={(text) => {
            setGoal(text);
            setProblem(null);
          }}
          problem={problem}
          maxLength={LONGEST_TEXT}
          returnKeyType="done"
        />
        <Choices<DeepLength>
          label="How long"
          options={DEEP_LENGTHS.map((minutes) => ({
            value: minutes,
            title: `${minutes} min`,
          }))}
          value={length}
          onChange={setLength}
        />
        <View style={styles.button}>
          <BigButton
            title="Begin"
            onPress={begin}
            icon={(color) => (
              <MaterialIcons name="waves" size={20} color={color} />
            )}
          />
        </View>
      </View>
      <Section title="Before you begin">
        {Platform.OS === 'android' ? (
          <LinkRow
            icon={<Feather name="bell-off" {...icon} />}
            title="Silence your phone"
            about="Opens “Do not disturb”. The signal at the end is silent then, too."
            onPress={() => void silencePhone()}
          />
        ) : (
          <Row
            icon={<Feather name="bell-off" {...icon} />}
            title="Silence your phone"
            about="Turn on a Focus in the Control Center. The signal at the end is silent then, too."
          />
        )}
        <Row
          icon={<Feather name="edit-3" {...icon} />}
          title="If something else comes to mind"
          about="Write it down on the next page and go on. It waits for you until you are done."
        />
      </Section>
      {children}
      {state.past.length > 0 && (
        <Section title="Before this">
          {state.past.slice(0, SHOWN).map(({ at, minutes, goal, isDone }) => {
            const when = `${dayName(dateKeyOf(new Date(at)), today)}, ${minutes} minutes`;
            return isDone ? (
              <Row
                key={at}
                icon={<Feather name="check" {...icon} />}
                title={goal}
                about={when}
              />
            ) : (
              <LinkRow
                key={at}
                icon={<Feather name="rotate-ccw" {...icon} />}
                title={goal}
                about={`${when}. Tap to go on with it.`}
                onPress={() => {
                  setGoal(goal);
                  setProblem(null);
                  field.current?.focus();
                }}
              />
            );
          })}
        </Section>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  form: { marginTop: 20, gap: 4 },
  button: { marginTop: 14 },
});
