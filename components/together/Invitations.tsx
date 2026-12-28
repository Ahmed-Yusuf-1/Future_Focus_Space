import { useEffect, useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { router } from 'expo-router';
import {
  openInvitation,
  watchInvitations,
  type Invitation,
} from '../invitations';
import type { SessionUser } from '../session/sessionUser';
import { useTheme } from '../ThemeContext';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Notice } from '../ui/Notice';
import { LinkRow } from '../ui/Row';
import { answer, say } from './session';

/**
 * Invitations from others. The newest opens as a question. While somebody is
 * studying, or after they put it off, it only waits in a row on the page.
 */
export function Invitations({
  user,
  opened,
  isBusy,
}: {
  user: SessionUser;
  /** From a notification or a link. */
  opened: string | null;
  isBusy: boolean;
}) {
  const { colors } = useTheme();
  const [waiting, setWaiting] = useState<Invitation[]>([]);
  const [putOff, setPutOff] = useState<string[]>([]);
  const [picked, setPicked] = useState<Invitation | null>(null);
  const email = user.email?.trim().toLowerCase();

  useEffect(() => {
    if (!email) return;
    return watchInvitations(email, setWaiting, (error) =>
      console.warn('Could not look for invitations', error),
    );
  }, [email]);

  useEffect(() => {
    if (!opened || !email) return;
    let isHere = true;
    void openInvitation(opened, email).then(({ invitation, problem }) => {
      if (!isHere) return;
      if (invitation) setPicked(invitation);
      if (problem) say(problem, true);
      router.setParams({ invite: undefined });
    });
    return () => {
      isHere = false;
    };
  }, [opened, email]);

  const newest = waiting.reduce<Invitation | null>(
    (best, one) => (best && best.createdAt >= one.createdAt ? best : one),
    null,
  );
  // One that was taken back in the meantime closes by itself.
  const asked =
    picked ??
    (newest && !isBusy && !putOff.includes(newest.id) ? newest : null);

  const close = () => {
    if (asked) setPutOff((ids) => [...ids, asked.id]);
    setPicked(null);
  };

  return (
    <>
      {newest && !asked && (
        <LinkRow
          icon={
            <MaterialCommunityIcons
              name="email-outline"
              size={20}
              color={colors.text}
            />
          }
          title={`${newest.senderName?.trim() || 'Somebody'} has invited you`}
          about="Study with the same timer"
          onPress={() => setPicked(newest)}
        />
      )}
      {asked && (
        <Question
          key={asked.id}
          invitation={asked}
          myName={user.displayName?.trim().split(/\s+/)[0] || 'A Friend'}
          isStudying={isBusy}
          onClose={close}
        />
      )}
    </>
  );
}

function Question({
  invitation,
  myName,
  isStudying,
  onClose,
}: {
  invitation: Invitation;
  myName: string;
  isStudying: boolean;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  const [answering, setAnswering] = useState<'yes' | 'no' | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const name = invitation.senderName?.trim() || 'Somebody';

  const reply = async (isYes: boolean) => {
    setProblem(null);
    setAnswering(isYes ? 'yes' : 'no');
    const wrong = await answer(invitation, isYes, myName);
    setAnswering(null);
    if (wrong) setProblem(wrong);
    else onClose();
  };

  const text = { color: colors.text };
  return (
    <Dialog
      isOpen
      onClose={() => !answering && onClose()}
      title={`Study with ${name}?`}
      actions={
        <>
          <Button
            title="Join"
            onPress={() => void reply(true)}
            isBusy={answering === 'yes'}
            isDisabled={answering === 'no'}
          />
          <Button
            kind="plain"
            title="Not this time"
            onPress={() => void reply(false)}
            isBusy={answering === 'no'}
            isDisabled={answering === 'yes'}
          />
        </>
      }
    >
      {/* Anyone can choose a name. The server has checked the address. */}
      <Text style={[styles.text, text]}>From {invitation.senderEmail}</Text>
      <Text style={[styles.text, text]}>
        You will have the same timer, and both of you can pause it.
        {isStudying ? ` The timer you have now ends when ${name} starts.` : ''}
      </Text>
      {problem && <Notice kind="bad">{problem}</Notice>}
    </Dialog>
  );
}

const styles = StyleSheet.create({
  text: { fontFamily: 'Lato_400Regular', fontSize: 16, lineHeight: 23 },
});
