import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { useTheme } from '../ThemeContext';
import { isPaused, type Timer } from '../timer/clock';
import { HoldButton } from '../timer/HoldButton';
import { togglePause } from '../timer/timer';
import { BigButton } from '../ui/BigButton';
import { Button } from '../ui/Button';
import { TextField } from '../ui/TextField';
import { LONGEST_TEXT } from './rules';
import { MinutesLeft } from './SessionCard';

/** While it runs: the time, the goal, and a place for everything else. */
export function Running({
  timer,
  goal,
  kept,
  onKeep,
  onEnd,
}: {
  timer: Timer;
  goal: string;
  /** How many thoughts wait for later. What they say would only distract. */
  kept: number;
  onKeep: (text: string) => void;
  onEnd: () => void;
}) {
  const { colors } = useTheme();
  const [thought, setThought] = useState('');
  const isStill = isPaused(timer);
  const keep = () => {
    onKeep(thought);
    setThought('');
  };
  return (
    <View style={styles.all}>
      <MinutesLeft timer={timer} goal={goal} />
      <TextField
        label="Something else on your mind?"
        placeholder="Write it down and go on"
        value={thought}
        onChangeText={setThought}
        maxLength={LONGEST_TEXT}
        returnKeyType="done"
        onSubmitEditing={keep}
        aside={
          thought.trim() ? (
            <Button kind="link" title="Keep it for later" onPress={keep} />
          ) : (
            <Text style={[styles.kept, { color: colors.textSecondary }]}>
              {kept > 0 ? `${kept} kept for later` : ''}
            </Text>
          )
        }
      />
      <View style={styles.buttons}>
        <View style={styles.half}>
          <BigButton
            title={isStill ? 'Resume' : 'Pause'}
            onPress={togglePause}
            icon={(color) => (
              <FontAwesome
                name={isStill ? 'play' : 'pause'}
                size={16}
                color={color}
              />
            )}
          />
        </View>
        <HoldButton
          onEnd={onEnd}
          question="What you have done until now is added to your hours, from five minutes on."
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  all: { gap: 16 },
  kept: {
    fontFamily: 'Lato_400Regular',
    fontSize: 14,
    lineHeight: 19,
    paddingTop: 6,
  },
  buttons: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
});
