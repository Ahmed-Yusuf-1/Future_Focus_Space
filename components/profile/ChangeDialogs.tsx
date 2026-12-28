import { useRef, useState, type ReactNode } from 'react';
import { Keyboard, StyleSheet, Text } from 'react-native';
import { problemFor } from '../auth/authMessages';
import {
  checkEmail,
  checkName,
  checkNewPassword,
  cleanEmail,
} from '../auth/fields';
import { PasswordChecklist } from '../auth/PasswordChecklist';
import { sendToNewAddress } from '../auth/verification';
import { useTheme } from '../ThemeContext';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { TextField, type FieldRef } from '../ui/TextField';
import { changeName, changePassword } from './account';

type Props = { isOpen: boolean; onClose: () => void };

/** What the three have in common. */
function Form({
  isOpen,
  onClose,
  title,
  save,
  isBusy,
  onSave,
  children,
}: Props & {
  title: string;
  save: string;
  isBusy: boolean;
  onSave: () => void;
  children: ReactNode;
}) {
  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      title={title}
      actions={
        <>
          <Button title={save} onPress={onSave} isBusy={isBusy} />
          <Button kind="link" title="Cancel" onPress={onClose} />
        </>
      }
    >
      {children}
    </Dialog>
  );
}

/** Starts anew each time it is opened. */
export function NameDialog({
  name: saved,
  isOpen,
  onClose,
}: Props & { name: string }) {
  const [name, setName] = useState(saved);
  const [problem, setProblem] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const save = async () => {
    if (isBusy) return;
    const wrong = checkName(name);
    setProblem(wrong);
    if (wrong) return;
    setIsBusy(true);
    const failed = await changeName(name);
    setIsBusy(false);
    setProblem(failed);
    if (!failed) onClose();
  };
  return (
    <Form
      isOpen={isOpen}
      onClose={() => !isBusy && onClose()}
      title="Your name"
      save="Save"
      isBusy={isBusy}
      onSave={() => void save()}
    >
      <TextField
        label="Name"
        icon="user"
        value={name}
        onChangeText={(text) => {
          setName(text);
          setProblem(null);
        }}
        problem={problem}
        autoFocus
        autoComplete="name"
        autoCapitalize="words"
        maxLength={80}
        returnKeyType="done"
        onSubmitEditing={() => void save()}
      />
    </Form>
  );
}

export function EmailDialog({
  email: old,
  isOpen,
  onClose,
  onSent,
}: Props & { email: string; onSent: () => void }) {
  const { colors } = useTheme();
  const passwordField = useRef<FieldRef>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState<{ email?: string; password?: string }>(
    {},
  );
  const [isBusy, setIsBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const send = async () => {
    if (isBusy) return;
    const wrong =
      checkEmail(email) ??
      (cleanEmail(email) === cleanEmail(old)
        ? 'This is the address you have now.'
        : null);
    if (wrong) return setProblem({ email: wrong });
    if (!password) return setProblem({ password: 'Enter your password.' });
    Keyboard.dismiss();
    setProblem({});
    setIsBusy(true);
    try {
      await sendToNewAddress(cleanEmail(email), password);
      setSentTo(cleanEmail(email));
      onSent();
    } catch (error) {
      const { field, text } = problemFor(error);
      setProblem(
        field === 'password'
          ? { password: 'This is not your password.' }
          : { email: text },
      );
    } finally {
      setIsBusy(false);
    }
  };

  const text = [styles.text, { color: colors.text }];
  if (sentTo)
    return (
      <Dialog
        isOpen={isOpen}
        onClose={onClose}
        title="Check your email"
        actions={<Button title="Close" onPress={onClose} />}
      >
        <Text style={text}>
          We have sent a link to {sentTo}. Your address changes when you open
          it. After that, sign in again with the new one.
        </Text>
      </Dialog>
    );
  return (
    <Form
      isOpen={isOpen}
      onClose={() => !isBusy && onClose()}
      title="Change your email"
      save="Send the link"
      isBusy={isBusy}
      onSave={() => void send()}
    >
      <Text style={text}>
        We send a link to the new address, to be sure that it is yours.
      </Text>
      <TextField
        label="New email"
        icon="envelope"
        value={email}
        onChangeText={(changed) => {
          setEmail(changed);
          setProblem({});
        }}
        problem={problem.email}
        autoFocus
        keyboardType="email-address"
        autoComplete="email"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => passwordField.current?.focus()}
      />
      <TextField
        ref={passwordField}
        label="Your password"
        icon="lock"
        isPassword
        value={password}
        onChangeText={(changed) => {
          setPassword(changed);
          setProblem({});
        }}
        problem={problem.password}
        autoComplete="current-password"
        autoCapitalize="none"
        returnKeyType="send"
        onSubmitEditing={() => void send()}
      />
    </Form>
  );
}

export function PasswordDialog({ isOpen, onClose }: Props) {
  const { colors } = useTheme();
  const nextField = useRef<FieldRef>(null);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [problem, setProblem] = useState<{ current?: string; new?: string }>(
    {},
  );
  const [isBusy, setIsBusy] = useState(false);
  const [isDone, setIsDone] = useState(false);

  const save = async () => {
    if (isBusy) return;
    if (!current) return setProblem({ current: 'Enter your password.' });
    const wrong =
      checkNewPassword(next) ??
      (next === current ? 'This is the password you have now.' : null);
    if (wrong) return setProblem({ new: wrong });
    Keyboard.dismiss();
    setProblem({});
    setIsBusy(true);
    const failed = await changePassword(current, next);
    setIsBusy(false);
    if (failed) setProblem({ [failed.field]: failed.text });
    else setIsDone(true);
  };

  if (isDone)
    return (
      <Dialog
        isOpen={isOpen}
        onClose={onClose}
        title="Your password is changed"
        actions={<Button title="Close" onPress={onClose} />}
      >
        <Text style={[styles.text, { color: colors.text }]}>
          Other phones have to sign in again with the new one.
        </Text>
      </Dialog>
    );
  return (
    <Form
      isOpen={isOpen}
      onClose={() => !isBusy && onClose()}
      title="Change your password"
      save="Change it"
      isBusy={isBusy}
      onSave={() => void save()}
    >
      <TextField
        label="Password you have now"
        icon="lock"
        isPassword
        value={current}
        onChangeText={(text) => {
          setCurrent(text);
          setProblem({});
        }}
        problem={problem.current}
        autoFocus
        autoComplete="current-password"
        autoCapitalize="none"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => nextField.current?.focus()}
      />
      <TextField
        ref={nextField}
        label="New password"
        icon="lock"
        isPassword
        value={next}
        onChangeText={(text) => {
          setNext(text);
          setProblem({});
        }}
        problem={problem.new}
        autoComplete="new-password"
        textContentType="newPassword"
        passwordRules="minlength: 8; maxlength: 128; required: lower; required: upper; required: digit; required: [-!@#$%^&*()+_=];"
        autoCapitalize="none"
        returnKeyType="done"
        onSubmitEditing={() => void save()}
      />
      <PasswordChecklist password={next} />
    </Form>
  );
}

const styles = StyleSheet.create({
  text: { fontFamily: 'Lato_400Regular', fontSize: 16, lineHeight: 23 },
});
