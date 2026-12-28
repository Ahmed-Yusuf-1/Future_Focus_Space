import { StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../ThemeContext';
import { Button } from '../ui/Button';
import { leave, type Together } from './session';

function textFor({ stage, role, friend, email, isFriendAway }: Together) {
  const name = friend ?? 'your friend';
  if (stage === 'waiting')
    return email
      ? `Invitation sent to ${email}. It shows up when they sign in with this address.`
      : 'Connecting to your shared session…';
  if (stage === 'running')
    return isFriendAway
      ? `Studying with ${name}, who is away at the moment.`
      : `Studying with ${name}.`;
  return role === 'host'
    ? `${friend ?? 'Your friend'} is here. Start when you are both ready.`
    : `You have joined ${name}. The timer begins when they start it.`;
}

/** How things stand with the other person. */
export function TogetherCard({
  together,
  children,
}: {
  together: Together;
  children?: React.ReactNode;
}) {
  const { colors } = useTheme();
  const { stage, role, isOffline } = together;
  return (
    <View
      style={[
        styles.card,
        stage !== 'running' && styles.withLink,
        { backgroundColor: colors.card, borderColor: colors.cardBorder },
      ]}
    >
      <View style={styles.line} accessible accessibilityLiveRegion="polite">
        <MaterialCommunityIcons
          name={stage === 'waiting' ? 'email-fast-outline' : 'account-multiple'}
          size={22}
          color={colors.text}
        />
        <Text style={[styles.text, { color: colors.text }]}>
          {textFor(together)}
          {isOffline && stage !== 'waiting'
            ? ' There is no connection right now, so each timer goes on by itself.'
            : ''}
        </Text>
      </View>
      {children}
      {stage !== 'running' && (
        <Button
          kind="link"
          title={
            stage === 'waiting' && role === 'host'
              ? 'Take the invitation back'
              : 'Leave'
          }
          onPress={leave}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 18, padding: 16, gap: 6 },
  // The link has room of its own around it.
  withLink: { paddingBottom: 0 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  text: {
    flex: 1,
    fontFamily: 'Lato_400Regular',
    fontSize: 15,
    lineHeight: 21,
  },
});
