import { useRef, useState } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { continueWithGoogle, signInWithEmail } from '@/components/auth/account';
import type { AuthProblem } from '@/components/auth/authMessages';
import { EntryPage, GoogleButton } from '@/components/auth/EntryPage';
import { checkEmail } from '@/components/auth/fields';
import {
  dismissNotice,
  startGuest,
  useSession,
  type SessionNotice,
} from '@/components/session/session';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';
import { TextField, type FieldRef } from '@/components/ui/TextField';
import { useNavigationGuard } from '@/components/useNavigationGuard';

function noticeText(notice: SessionNotice): string {
  if (notice.kind === 'emailConfirmed') {
    return `${notice.email} is confirmed. Sign in with it to continue.`;
  }
  if (notice.kind === 'linkWaits') {
    return 'Sign in or create an account, and what you opened comes up right after.';
  }
  return 'You were signed out. This happens when the password or email of an account changes, or when it is closed. Sign in again to continue.';
}

export default function SignIn() {
  const router = useRouter();
  const goOnce = useNavigationGuard();
  const { stage, notice } = useSession();
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(
    params.email ?? (notice?.kind === 'emailConfirmed' ? notice.email : ''),
  );
  // Coming back from another page with an address that was typed there.
  const [arrivedWith, setArrivedWith] = useState(params.email);
  const [password, setPassword] = useState('');
  const [problem, setProblem] = useState<AuthProblem | null>(null);
  if (params.email && params.email !== arrivedWith) {
    setArrivedWith(params.email);
    setEmail(params.email);
    // They belong to the address that was here before.
    setPassword('');
    setProblem(null);
  }
  const [busy, setBusy] = useState<'email' | 'google' | null>(null);
  const passwordField = useRef<FieldRef>(null);

  const run = async (
    kind: 'email' | 'google',
    work: () => Promise<AuthProblem | null>,
  ) => {
    if (busy) return;
    Keyboard.dismiss();
    setProblem(null);
    setBusy(kind);
    setProblem(await work());
    setBusy(null);
  };

  const submit = () => {
    const wrongEmail = checkEmail(email);
    if (wrongEmail) return setProblem({ field: 'email', text: wrongEmail });
    if (!password)
      return setProblem({ field: 'password', text: 'Enter your password.' });
    void run('email', () => signInWithEmail(email, password));
  };

  const tryTimer = () =>
    goOnce(async () => {
      // Back to the timer that is running, not to a second one on top of it.
      if (stage === 'guest') return router.dismissTo('/pomodoro');
      await startGuest();
      router.push('/pomodoro');
    });

  // One message at a time, on the line closest to where it can be solved.
  const passwordLine =
    problem && problem.field !== 'email' ? problem.text : null;

  return (
    <EntryPage subtitle="Sign in to continue your learning journey.">
      {notice && (
        <View style={styles.notice}>
          <Notice kind={notice.kind === 'emailConfirmed' ? 'good' : 'calm'}>
            {noticeText(notice)}
          </Notice>
        </View>
      )}

      <TextField
        label="Email"
        icon="envelope"
        value={email}
        onChangeText={(text) => {
          setEmail(text);
          if (problem) setProblem(null);
          if (notice) dismissNotice();
        }}
        problem={problem?.field === 'email' ? problem.text : null}
        keyboardType="email-address"
        inputMode="email"
        autoComplete="email"
        textContentType="username"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => passwordField.current?.focus()}
      />
      <TextField
        ref={passwordField}
        label="Password"
        icon="lock"
        isPassword
        value={password}
        onChangeText={(text) => {
          setPassword(text);
          if (problem) setProblem(null);
        }}
        problem={passwordLine}
        isWrong={problem?.field === 'password'}
        autoComplete="current-password"
        textContentType="password"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="go"
        onSubmitEditing={submit}
        aside={
          <Button
            kind="link"
            title="Forgot it?"
            accessibilityHint="Sends an email to choose a new password"
            style={styles.forgot}
            onPress={() =>
              goOnce(() =>
                router.push({
                  pathname: '/forgot-password',
                  params: { email: email.trim() },
                }),
              )
            }
          />
        }
      />

      <View style={styles.actions}>
        <Button
          title="Sign in"
          onPress={submit}
          isBusy={busy === 'email'}
          isDisabled={busy === 'google'}
        />
        <GoogleButton
          onPress={() => void run('google', continueWithGoogle)}
          isBusy={busy === 'google'}
          isDisabled={busy === 'email'}
        />
      </View>

      <View style={styles.more}>
        <Button
          kind="link"
          title="New here? Create an account"
          onPress={() =>
            goOnce(() =>
              router.push({
                pathname: '/signup',
                params: { email: email.trim() },
              }),
            )
          }
        />
        <Button
          kind="link"
          title={
            stage === 'guest' ? 'Back to the timer' : 'Try the timer first'
          }
          onPress={tryTimer}
        />
      </View>
    </EntryPage>
  );
}

const styles = StyleSheet.create({
  notice: { marginBottom: 16 },
  forgot: { alignSelf: 'flex-start', marginRight: -20, marginTop: -4 },
  actions: { gap: 12, marginTop: 4 },
  more: { marginTop: 12 },
});
