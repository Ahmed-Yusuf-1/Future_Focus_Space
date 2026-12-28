import { StyleSheet, View } from 'react-native';
import { Feather, Ionicons } from '@expo/vector-icons';
import { ReportLink } from '../recall/Report';
import { useTheme } from '../ThemeContext';
import { CheckRow } from '../ui/CheckRow';
import { Section } from '../ui/Page';
import { FoldRow, LinkRow } from '../ui/Row';
import type { Plan } from './plan';

const ABOUT = `The Pomodoro Technique breaks your day into focus sessions of 25 minutes with breaks of 5, or 50 minutes with breaks of 10.

Take large projects apart into small steps that fit into a session, or put several small tasks into one. Focus followed by rest keeps you fresh, stops procrastination, and turns a mountain of work into goals you can reach.`;

/** The steps to tick off, and the way to write some. */
export function PlanCard({
  plan: { steps, isFromAi },
  onToggle,
  onEdit,
  isRunning,
}: {
  plan: Plan;
  onToggle: (place: number) => void;
  onEdit: () => void;
  isRunning: boolean;
}) {
  const { colors } = useTheme();
  const hasPlan = steps.length > 0;
  return (
    <Section title={hasPlan ? 'Your plan' : 'Make it simple'}>
      {hasPlan && (
        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.cardBorder },
          ]}
        >
          {steps.map((step, place) => (
            <CheckRow
              key={place}
              text={step.text}
              isDone={step.isDone}
              onPress={() => onToggle(place)}
            />
          ))}
        </View>
      )}
      <LinkRow
        icon={<Feather name="edit-3" size={18} color={colors.text} />}
        title={hasPlan ? 'Change your plan' : 'Create a to-do list'}
        about={
          hasPlan ? undefined : 'Small steps are easier to begin than big ones'
        }
        onPress={onEdit}
      />
      {hasPlan && isFromAi && (
        <ReportLink
          title="Something is wrong with this plan"
          place="plan"
          content={steps.map((step) => step.text).join('\n')}
        />
      )}
      {!isRunning && !hasPlan && (
        <FoldRow
          icon={
            <Ionicons name="information-circle" size={20} color={colors.text} />
          }
          title="What is Pomodoro?"
          more={ABOUT}
        />
      )}
    </Section>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
});
