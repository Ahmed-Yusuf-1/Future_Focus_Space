import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';
import { reportAiAnswer } from '../server/calls';
import { explainServerProblem } from '../server/serverProblem';
import { useTheme } from '../ThemeContext';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Notice } from '../ui/Notice';
import { Choices } from '../ui/Row';
import { TextField } from '../ui/TextField';

type Report = Parameters<typeof reportAiAnswer>[0];

/** Lets somebody say that the AI wrote something wrong or offensive. */
export function ReportLink({
  title,
  place,
  content,
  onReported,
}: {
  title: string;
  place: Report['place'];
  /** What the AI wrote. It goes along, without a name. */
  content: string;
  onReported?: () => void;
}) {
  const { colors } = useTheme();
  const [isOpen, setIsOpen] = useState(false);
  const [isSent, setIsSent] = useState(false);
  const [reason, setReason] = useState<Report['reason']>('wrong');
  const [comment, setComment] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const send = async () => {
    setProblem(null);
    setIsBusy(true);
    try {
      await reportAiAnswer({ place, reason, content, comment });
      setIsSent(true);
    } catch (error) {
      setProblem(
        explainServerProblem(error, 'This was not sent. Please try again.'),
      );
    } finally {
      setIsBusy(false);
    }
  };
  const close = () => {
    if (isBusy) return;
    setIsOpen(false);
    if (isSent) onReported?.();
  };

  const text = [styles.text, { color: colors.text }];
  return (
    <>
      <Button kind="link" title={title} onPress={() => setIsOpen(true)} />
      {isSent ? (
        <Dialog
          isOpen={isOpen}
          onClose={close}
          title="Thank you"
          actions={<Button title="Close" onPress={close} />}
        >
          <Text style={text}>
            Your report helps to make this better.
            {onReported ? ' This question will not come back.' : ''}
          </Text>
        </Dialog>
      ) : (
        <Dialog
          isOpen={isOpen}
          onClose={close}
          title="What is wrong?"
          actions={
            <>
              <Button
                title={isBusy ? 'Sending…' : 'Send'}
                onPress={() => void send()}
                isBusy={isBusy}
              />
              <Button kind="link" title="Cancel" onPress={close} />
            </>
          }
        >
          <Choices<Report['reason']>
            label="What is wrong?"
            options={[
              { value: 'wrong', title: 'Not true' },
              { value: 'offensive', title: 'Offensive' },
              { value: 'other', title: 'Other' },
            ]}
            value={reason}
            onChange={setReason}
          />
          <TextField
            label="Tell us more, if you like"
            value={comment}
            onChangeText={setComment}
            multiline
            maxLength={500}
          />
          {problem && <Notice kind="bad">{problem}</Notice>}
          <Text style={[styles.small, { color: colors.textSecondary }]}>
            We get what the AI wrote and your words, without your name.
          </Text>
        </Dialog>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  text: { fontFamily: 'Lato_400Regular', fontSize: 16, lineHeight: 23 },
  small: { fontFamily: 'Lato_400Regular', fontSize: 14, lineHeight: 19 },
});
