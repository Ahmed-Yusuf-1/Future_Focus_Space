import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { emailregex } from '../regex';
import { inviteToSession } from '../server/calls';
import { explainServerProblem } from '../server/serverProblem';
import type { SessionUser } from '../session/sessionUser';
import { useTheme } from '../ThemeContext';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { TextField } from '../ui/TextField';
import { noteInvite, readRecentInvites } from './recentInvites';

/** Asks for the address of a friend and invites them. */
export function InviteDialog({
  isOpen,
  user,
  onClose,
  onInvited,
}: {
  isOpen: boolean;
  user: SessionUser | null;
  onClose: () => void;
  onInvited: (inviteId: string, email: string) => void;
}) {
  const { colors } = useTheme();
  const [address, setAddress] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [recent, setRecent] = useState<string[]>([]);
  const ownEmail = user?.email ?? null;

  useEffect(() => {
    if (!isOpen || !ownEmail) return;
    let isHere = true;
    void readRecentInvites(ownEmail).then((emails) => {
      if (isHere) setRecent(emails);
    });
    return () => {
      isHere = false;
    };
  }, [isOpen, ownEmail]);

  const close = () => {
    if (isSending) return;
    setProblem(null);
    onClose();
  };

  const invite = async () => {
    if (!ownEmail) return;
    const friend = address.trim().toLowerCase();
    if (!emailregex.test(friend)) {
      setProblem('Please enter a complete email address.');
      return;
    }
    if (friend === ownEmail.trim().toLowerCase()) {
      setProblem('You cannot invite yourself.');
      return;
    }
    setProblem(null);
    setIsSending(true);
    try {
      const { inviteId } = await inviteToSession({
        receiverEmail: friend,
        senderName: user?.displayName?.trim().split(/\s+/)[0] ?? '',
      });
      setAddress('');
      void noteInvite(ownEmail, friend);
      onInvited(inviteId, friend);
    } catch (error) {
      setProblem(
        explainServerProblem(error, 'Failed to send invite. Please try again.'),
      );
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Dialog
      isOpen={isOpen}
      onClose={close}
      title="Invite a friend"
      actions={
        <>
          <Button
            title={isSending ? 'Inviting…' : 'Invite'}
            onPress={() => void invite()}
            isBusy={isSending}
          />
          <Button kind="link" title="Cancel" onPress={close} />
        </>
      }
    >
      <TextField
        label="Email of your friend"
        icon="envelope"
        value={address}
        onChangeText={(text) => {
          setAddress(text);
          setProblem(null);
        }}
        problem={problem}
        autoFocus
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="send"
        onSubmitEditing={() => void invite()}
      />
      {recent.length > 0 && (
        <View style={styles.recent}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            Invited lately
          </Text>
          {recent.map((email) => (
            <Pressable
              key={email}
              onPress={() => {
                setAddress(email);
                setProblem(null);
              }}
              accessibilityRole="button"
              accessibilityLabel={email}
              accessibilityHint="Fills in this address"
              style={({ pressed }) => [
                styles.email,
                {
                  borderColor: colors.cardBorder,
                  backgroundColor:
                    address.trim().toLowerCase() === email
                      ? colors.green
                      : colors.inputBg,
                },
                pressed && styles.pressed,
              ]}
            >
              <Text style={[styles.emailText, { color: colors.text }]}>
                {email}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </Dialog>
  );
}

const styles = StyleSheet.create({
  recent: { gap: 8 },
  label: { fontFamily: 'Lato_400Regular', fontSize: 14, lineHeight: 19 },
  email: {
    minHeight: 48,
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  emailText: { fontFamily: 'Lato_400Regular', fontSize: 15, lineHeight: 21 },
  pressed: { opacity: 0.6 },
});
