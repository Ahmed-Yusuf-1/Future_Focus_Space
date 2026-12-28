import { useEffect, useState } from 'react';
import { AppState, Keyboard, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useIsFocused } from 'expo-router/react-navigation';
import { problemFor } from '@/components/auth/authMessages';
import { checkEmail, cleanEmail } from '@/components/auth/fields';
import { openMailApp } from '@/components/auth/openMailApp';
import {
  checkConfirmation,
  resendWait,
  sendConfirmation,
  sendToNewAddress,
} from '@/components/auth/verification';
import { Logo } from '@/components/brand/Logo';
import { signOutHere, useSessionUser } from '@/components/session/session';
import { useTheme } from '@/components/ThemeContext';
import { Button } from '@/components/ui/Button';
import { FormPage } from '@/components/ui/FormPage';
import { Notice } from '@/components/ui/Notice';
import { TextField } from '@/components/ui/TextField';
import { useKeyboard } from '@/components/ui/useKeyboard';
import { useNavigationGuard } from '@/components/useNavigationGuard';

const CHECK_EVERY_MS = 4000;

type Message = { kind: 'good' | 'bad'; text: string };

/** Asks the server again and again while this page is being looked at. */
function useCheckConfirmation(isActive: boolean) {
  useEffect(() => {
    if (!isActive) return;
    let isChecking = false;
    const check = async () => {
      if (isChecking || AppState.currentState !== 'active') return;
      isChecking = true;
      await checkConfirmation().catch(() => false);
      isChecking = false;
    };
    void check();
    const timer = setInterval(check, CHECK_EVERY_MS);
    // At once when coming back from the email app.
    const returned = AppState.addEventListener('change', check);
    return () => {
      clearInterval(timer);
      returned.remove();
    };
  }, [isActive]);
}

/** Counts down to when another email can be sent. */
function useResendWait(
  uid: string | undefined,
): [seconds: number, restart: () => void] {
  const [wait, setWait] = useState(() => (uid ? resendWait(uid) : 0));

  useEffect(() => {
    if (!uid) return;
    const timer = setInterval(() => setWait(resendWait(uid)), 500);
    return () => clearInterval(timer);
  }, [uid]);

  return [Math.ceil(wait / 1000), () => setWait(uid ? resendWait(uid) : 0)];
}

export default function VerifyEmail() {
  const router = useRouter();
  const goOnce = useNavigationGuard();
  const { colors } = useTheme();
  const user = useSessionUser();
  const isFocused = useIsFocused();
  const isTyping = useKeyboard();
  const [seconds, restartWait] = useResendWait(user?.uid);
  const [newAddress, setNewAddress] = useState<string | null>(null);
  const [isChanging, setIsChanging] = useState(false);
  // Sending to a new address again after a while needs the password.
  const [mustConfirm, setMustConfirm] = useState(false);
  const [message, setMessage] = useState<Message | null>(null);
  const [isSending, setIsSending] = useState(false);
  useCheckConfirmation(isFocused);

  const address = newAddress ?? user?.email ?? 'your email address';

  const resend = async () => {
    setIsSending(true);
    setMessage(null);
    try {
      await (newAddress ? sendToNewAddress(newAddress) : sendConfirmation());
      setMessage({
        kind: 'good',
        text: 'Sent again. Only the newest link works.',
      });
    } catch (error) {
      const { field, text } = problemFor(error);
      if (newAddress && field === 'password') {
        setMustConfirm(true);
        setIsChanging(true);
      } else {
        setMessage({ kind: 'bad', text });
      }
    }
    restartWait();
    setIsSending(false);
  };

  const openMail = async () => {
    if (!(await openMailApp())) {
      setMessage({
        kind: 'bad',
        text: 'No email app was found. Open your inbox another way.',
      });
    }
  };

  return (
    <FormPage>
      <Logo isActive={isFocused} isCompact={isTyping} scale={0.7} />
      <Text
        style={[styles.title, { color: colors.text }]}
        accessibilityRole="header"
      >
        Check your email
      </Text>
      <Text style={[styles.body, { color: colors.text }]}>
        We sent a link to <Text style={styles.address}>{address}</Text>. Open it
        on any device,{' '}
        {newAddress
          ? 'then sign in with this address if you are asked to.'
          : 'and this page moves on by itself.'}
      </Text>

      {message && (
        <View style={styles.message}>
          <Notice kind={message.kind}>{message.text}</Notice>
        </View>
      )}

      {isChanging ? (
        <ChangeAddress
          again={mustConfirm ? newAddress : null}
          onCancel={() => setIsChanging(false)}
          onSent={(email) => {
            setNewAddress(email);
            setIsChanging(false);
            restartWait();
            setMessage({
              kind: 'good',
              text: 'The link is on its way to the new address.',
            });
          }}
        />
      ) : (
        <>
          <View style={styles.actions}>
            <Button title="Open my email app" onPress={() => void openMail()} />
            <Button
              kind="plain"
              title={
                seconds > 0
                  ? `Send again in ${seconds} s`
                  : 'Send the email again'
              }
              onPress={() => void resend()}
              isBusy={isSending}
              isDisabled={seconds > 0}
            />
          </View>
          <View style={styles.more}>
            <Button
              kind="link"
              title="Wrong address? Change it"
              onPress={() => {
                setMessage(null);
                setMustConfirm(false);
                setIsChanging(true);
              }}
            />
            <Button
              kind="link"
              title="Use the timer while you wait"
              onPress={() => goOnce(() => router.push('/pomodoro'))}
            />
            <Button
              kind="link"
              title="Sign out"
              onPress={() => void signOutHere()}
            />
          </View>
        </>
      )}
    </FormPage>
  );
}

function ChangeAddress({
  again,
  onSent,
  onCancel,
}: {
  /** An address that was entered before and only needs the password now. */
  again: string | null;
  onSent: (email: string) => void;
  onCancel: () => void;
}) {
  const [email, setEmail] = useState(again ?? '');
  const [password, setPassword] = useState('');
  // Only needed when the sign-in was a while ago.
  const [needsPassword, setNeedsPassword] = useState(again !== null);
  const [problem, setProblem] = useState<{ email?: string; password?: string }>(
    again === null
      ? {}
      : { password: 'Enter your password to send it once more.' },
  );
  const [isBusy, setIsBusy] = useState(false);

  const submit = async () => {
    if (isBusy) return;
    const wrongEmail = checkEmail(email);
    if (wrongEmail) return setProblem({ email: wrongEmail });
    if (needsPassword && !password)
      return setProblem({ password: 'Enter your password.' });

    Keyboard.dismiss();
    setProblem({});
    setIsBusy(true);
    try {
      await sendToNewAddress(
        cleanEmail(email),
        needsPassword ? password : undefined,
      );
      onSent(cleanEmail(email));
    } catch (error) {
      const { field, text } = problemFor(error);
      if (field === 'password') setNeedsPassword(true);
      setProblem(field === 'password' ? { password: text } : { email: text });
      setIsBusy(false);
    }
  };

  return (
    <View>
      <TextField
        label="New email"
        icon="envelope"
        value={email}
        onChangeText={(text) => {
          setEmail(text);
          setProblem({});
        }}
        problem={problem.email}
        keyboardType="email-address"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        autoCorrect={false}
        autoFocus
        returnKeyType={needsPassword ? 'next' : 'send'}
        onSubmitEditing={() => void submit()}
      />
      {needsPassword && (
        <TextField
          label="Your password"
          icon="lock"
          isPassword
          value={password}
          onChangeText={(text) => {
            setPassword(text);
            setProblem({});
          }}
          problem={problem.password}
          autoComplete="current-password"
          textContentType="password"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="send"
          onSubmitEditing={() => void submit()}
        />
      )}
      <View style={styles.actions}>
        <Button
          title="Send the link there"
          onPress={() => void submit()}
          isBusy={isBusy}
        />
        <Button
          kind="link"
          title="Keep the current address"
          onPress={onCancel}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  title: {
    fontFamily: 'PlayfairDisplay_400Regular',
    fontSize: 30,
    includeFontPadding: false,
    textAlign: 'center',
  },
  body: {
    fontFamily: 'Lato_400Regular',
    fontSize: 17,
    lineHeight: 25,
    textAlign: 'center',
    marginTop: 8,
    marginBottom: 20,
  },
  address: { textDecorationLine: 'underline' },
  message: { marginBottom: 16 },
  actions: { gap: 12 },
  more: { marginTop: 10 },
});
