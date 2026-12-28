import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { Rating, waitOf, type Grade, type Outcomes } from '../fsrsService';
import { useTheme } from '../ThemeContext';

/**
 * How well it was remembered, and when the card comes back for each answer.
 * "Forgot" and not "Again" or "Difficult": people who press "Hard" for a card
 * they did not remember see it far too late.
 */
const ANSWERS: { grade: Grade; name: string }[] = [
  { grade: Rating.Again, name: 'Forgot' },
  { grade: Rating.Hard, name: 'Hard' },
  { grade: Rating.Good, name: 'Good' },
  { grade: Rating.Easy, name: 'Easy' },
];

export function RatingButtons({
  outcomes,
  seenAt,
  onAnswer,
}: {
  outcomes: Outcomes;
  seenAt: number;
  onAnswer: (grade: Grade) => void;
}) {
  const { colors } = useTheme();
  const { width, fontScale } = useWindowDimensions();
  const isNarrow = width / fontScale < 330;
  const faces: Record<Grade, string> = {
    [Rating.Again]: colors.drawerBg,
    [Rating.Hard]: colors.beige,
    [Rating.Good]: colors.blue,
    [Rating.Easy]: colors.green,
  };

  return (
    <View>
      <Text style={[styles.ask, { color: colors.textSecondary }]}>
        How well did you remember it?
      </Text>
      <View style={styles.buttons}>
        {ANSWERS.map(({ grade, name }) => {
          const wait = waitOf(outcomes[grade], seenAt);
          const color = grade === Rating.Again ? '#F2F0E9' : colors.text;
          return (
            <Pressable
              key={grade}
              onPress={() => onAnswer(grade)}
              accessibilityRole="button"
              accessibilityLabel={`${name}. Comes back in ${wait}`}
              style={({ pressed }) => [
                styles.button,
                {
                  backgroundColor: faces[grade],
                  borderColor: colors.fieldBorder,
                  flexBasis: isNarrow ? '45%' : 0,
                },
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.name, { color }]}>{name}</Text>
              <Text style={[styles.wait, { color }]}>{wait}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  ask: {
    fontFamily: 'Lato_400Regular',
    fontSize: 15,
    lineHeight: 21,
    textAlign: 'center',
    marginBottom: 10,
  },
  buttons: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  button: {
    flexGrow: 1,
    minHeight: 60,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 4,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { opacity: 0.6 },
  name: { fontFamily: 'Lato_400Regular', fontSize: 16, lineHeight: 22 },
  wait: {
    fontFamily: 'Lato_400Regular',
    fontSize: 13,
    lineHeight: 18,
    opacity: 0.85,
  },
});
