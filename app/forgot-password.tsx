import { useState } from 'react';
import { Keyboard, StyleSheet, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { sendPasswordResetEmail } from 'firebase/auth';
import { errorCode, problemFor } from '@/components/auth/authMessages';
import { EntryPage } from '@/components/auth/EntryPage';
import { checkEmail, cleanEmail } from '@/components/auth/fields';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';
import { TextField } from '@/components/ui/TextField';
import { auth } from '@/firebase/firebaseConfig';

export default function ForgotPassword() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string }>();
  const [email, setEmail] = useState(params.email ?? '');
  const [problem, setProblem] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  const submit = async () => {
    if (isBusy) return;
    Keyboard.dismiss();
    const wrongEmail = checkEmail(email);
    if (wrongEmail) return setProblem(wrongEmail);

    setProblem(null);
    setIsBusy(true);
    try {
      await sendPasswordResetEmail(auth, cleanEmail(email));
      setSentTo(cleanEmail(email));
    } catch (error) {
      // Whether an account exists is nobody else's business, so an unknown
      // address gets the same answer as a known one.
      if (errorCode(error) === 'auth/user-not-found')
        setSentTo(cleanEmail(email));
      else setProblem(problemFor(error).text);
    }
    setIsBusy(false);
  };

  return (
    <EntryPage
      subtitle={
        sentTo
          ? 'Check your email.'
          : 'We will email you a link to choose a new password.'
      }
    >
      {sentTo ? (
        <View style={styles.sent}>
          <Notice kind="good">
            {`If ${sentTo} has an account with a password, a link is on its way. It can take a minute. Look in the spam folder too.`}
          </Notice>
        </View>
      ) : (
        <TextField
          label="Email"
          icon="envelope"
          value={email}
          onChangeText={(text) => {
            setEmail(text);
            setProblem(null);
          }}
          problem={problem}
          keyboardType="email-address"
          inputMode="email"
          autoComplete="email"
          textContentType="username"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="send"
          onSubmitEditing={() => void submit()}
        />
      )}

      <View style={styles.actions}>
        {!sentTo && (
          <Button
            title="Send the link"
            onPress={() => void submit()}
            isBusy={isBusy}
          />
        )}
        <Button
          kind={sentTo ? 'main' : 'link'}
          title="Back to sign in"
          onPress={() =>
            router.dismissTo({
              pathname: '/signin',
              params: { email: email.trim() },
            })
          }
        />
        {sentTo && (
          <Button
            kind="link"
            title="Use another address"
            onPress={() => setSentTo(null)}
          />
        )}
      </View>
    </EntryPage>
  );
}

const styles = StyleSheet.create({
  sent: { marginBottom: 16 },
  actions: { gap: 8, marginTop: 4 },
});
