import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { dateKeyOf } from '../data/dates';
import { deleteEvent, saveEvent, type StudyEvent } from '../data/events';
import { tellNotSaved } from '../data/problem';
import { getTechniqueRoute } from '../studyTechniqueRoutes';
import { useTheme } from '../ThemeContext';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Choices } from '../ui/Row';
import { TextField } from '../ui/TextField';
import { dateOf, dayName, minutesInWords, startOf, timeName } from './days';
import {
  againForm,
  eventOf,
  formOf,
  newForm,
  OTHER,
  TECHNIQUES,
  timeOf,
  whatIsWrong,
  type Form,
  type Problem,
} from './form';
import { WhenField } from './WhenField';

type Step =
  | { name: 'look' | 'delete'; event: StudyEvent }
  /** Without an event it is a new one. */
  | { name: 'write'; event: StudyEvent | null };
export type Opened = { step: Step; form: Form };

export const toPlan = (dateKey: string): Opened => ({
  step: { name: 'write', event: null },
  form: newForm(dateKey, Date.now()),
});
export const toLook = (event: StudyEvent): Opened => ({
  step: { name: 'look', event },
  form: formOf(event),
});

const NOTHING = toPlan('2026-01-01');

/** Shows what is planned, and plans, changes and deletes it. */
export function EventDialog({
  opened,
  now,
  onClose,
  onSaved,
  onDeleted,
}: {
  opened: Opened | null;
  now: number;
  onClose: () => void;
  onSaved: (event: StudyEvent) => void;
  onDeleted: () => void;
}) {
  const [last, setLast] = useState<Opened | null>(null);
  const [{ step, form }, setCurrent] = useState(NOTHING);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  // While it closes, it keeps showing what it showed.
  if (opened !== last) {
    setLast(opened);
    if (opened) {
      setCurrent(opened);
      setProblem(null);
    }
  }
  const today = dateKeyOf(new Date(now));
  const goTo = (next: Step, filled = form) => {
    setProblem(null);
    setCurrent({ step: next, form: filled });
  };
  const close = () => {
    if (!isBusy) onClose();
  };

  const save = async () => {
    const wrong = whatIsWrong(form, Date.now());
    setProblem(wrong);
    if (wrong) return;
    const id = step.event?.id ?? `${form.dateKey}-${Date.now()}`;
    const event = eventOf(form, id);
    setIsBusy(true);
    try {
      await saveEvent(event);
      onSaved(event);
    } catch (error) {
      // The form stays open, so that nothing has to be typed again.
      tellNotSaved('The session', error);
    } finally {
      setIsBusy(false);
    }
  };
  const remove = async (event: StudyEvent) => {
    setIsBusy(true);
    try {
      await deleteEvent(event.id);
      onDeleted();
    } catch (error) {
      tellNotSaved('The change', error);
    } finally {
      setIsBusy(false);
    }
  };

  if (step.name === 'write')
    return (
      <Dialog
        isOpen={!!opened}
        onClose={close}
        title={step.event ? 'Change it' : 'Plan a session'}
        actions={
          <>
            <Button title="Save" onPress={() => void save()} isBusy={isBusy} />
            <Button kind="link" title="Cancel" onPress={close} />
          </>
        }
      >
        <Fields
          form={form}
          today={today}
          problem={problem}
          onChange={(changed) => goTo(step, { ...form, ...changed })}
        />
      </Dialog>
    );

  const { event } = step;
  if (step.name === 'delete')
    return (
      <Dialog
        isOpen={!!opened}
        onClose={() => goTo({ name: 'look', event })}
        title={`Delete “${event.title}”?`}
        actions={
          <>
            <Button
              title="Keep it"
              onPress={() => goTo({ name: 'look', event })}
            />
            <Button
              kind="plain"
              title="Delete"
              onPress={() => void remove(event)}
              isBusy={isBusy}
            />
          </>
        }
      >
        <Details event={event} today={today} />
      </Dialog>
    );

  const isPast = startOf(event) <= now;
  return (
    <Dialog
      isOpen={!!opened}
      onClose={close}
      title={event.title}
      actions={
        <>
          <StartButton event={event} onClose={close} />
          <Button
            kind="plain"
            title={isPast ? 'Plan it again' : 'Change it'}
            onPress={() =>
              isPast
                ? goTo(
                    { name: 'write', event: null },
                    againForm(event, Date.now()),
                  )
                : goTo({ name: 'write', event }, formOf(event))
            }
          />
          <Button
            kind="link"
            title="Delete"
            onPress={() => goTo({ name: 'delete', event })}
          />
        </>
      }
    >
      <Details event={event} today={today} />
    </Dialog>
  );
}

/** Goes to the page of the technique, if there is one. */
function StartButton({
  event,
  onClose,
}: {
  event: StudyEvent;
  onClose: () => void;
}) {
  const router = useRouter();
  const route = getTechniqueRoute(event.technique, event.title);
  if (!route) return null;
  return (
    <Button
      title={`Open ${event.technique}`}
      onPress={() => {
        onClose();
        router.push(route as Href);
      }}
    />
  );
}

function Details({ event, today }: { event: StudyEvent; today: string }) {
  const { colors } = useTheme();
  const text = [styles.text, { color: colors.text }];
  return (
    <View style={styles.details}>
      <Text style={text}>
        {dayName(event.dateKey, today)} at {timeName(event.time)}, for{' '}
        {minutesInWords(event.durationMinutes)}
      </Text>
      <Text style={text}>
        {[event.technique, event.techniqueSummary].filter(Boolean).join('. ')}
      </Text>
      {event.notes && <Text style={text}>{event.notes}</Text>}
    </View>
  );
}

function Fields({
  form,
  today,
  problem,
  onChange,
}: {
  form: Form;
  today: string;
  problem: Problem | null;
  onChange: (changed: Partial<Form>) => void;
}) {
  const { colors } = useTheme();
  const wrongIn = (field: keyof Form) =>
    problem?.field === field ? problem.text : null;
  const when = dateOf(form.dateKey, form.time);
  return (
    <View>
      <TextField
        label="What do you want to study?"
        placeholder="Biology, chapter 4"
        value={form.title}
        onChangeText={(title) => onChange({ title })}
        problem={wrongIn('title')}
        maxLength={100}
        returnKeyType="done"
      />
      <Text style={[styles.label, { color: colors.text }]}>How?</Text>
      <Choices
        label="How do you want to study?"
        options={[...TECHNIQUES, OTHER].map((value) => ({
          value,
          title: value,
        }))}
        value={form.technique}
        onChange={(technique) => onChange({ technique })}
        width={128}
      />
      {form.technique === OTHER && (
        <View style={styles.other}>
          <TextField
            label="Name of it"
            placeholder="Reading"
            value={form.other}
            onChangeText={(other) => onChange({ other })}
            problem={wrongIn('other')}
            maxLength={60}
            returnKeyType="done"
          />
        </View>
      )}
      <View style={styles.when}>
        <WhenField
          label="Day"
          mode="date"
          value={when}
          text={dayName(form.dateKey, today)}
          earliest={dateOf(today)}
          onChange={(date) => onChange({ dateKey: dateKeyOf(date) })}
        />
        <WhenField
          label="Time"
          mode="time"
          value={when}
          text={timeName(form.time)}
          isWrong={!!wrongIn('time')}
          onChange={(date) => onChange({ time: timeOf(date) })}
        />
      </View>
      <Text
        accessibilityLiveRegion="polite"
        accessibilityRole={wrongIn('time') ? 'alert' : undefined}
        style={[styles.problem, { color: colors.errorText }]}
      >
        {wrongIn('time') ?? ''}
      </Text>
      <TextField
        label="How many minutes?"
        value={form.minutes}
        onChangeText={(minutes) => onChange({ minutes })}
        problem={wrongIn('minutes')}
        keyboardType="number-pad"
        maxLength={4}
        returnKeyType="done"
      />
      <TextField
        label="Notes, if you like"
        value={form.notes}
        onChangeText={(notes) => onChange({ notes })}
        multiline
        maxLength={2000}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  text: { fontFamily: 'Lato_400Regular', fontSize: 16, lineHeight: 23 },
  details: { gap: 8 },
  label: {
    fontFamily: 'Lato_400Regular',
    fontSize: 15,
    lineHeight: 20,
    marginBottom: 6,
  },
  other: { marginTop: 14 },
  when: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 18,
  },
  problem: {
    minHeight: 26,
    paddingTop: 4,
    fontFamily: 'Lato_400Regular',
    fontSize: 14,
    lineHeight: 19,
  },
});
