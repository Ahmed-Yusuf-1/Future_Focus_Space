import { useEffect, useRef, useState } from 'react';
import { Keyboard, Linking, StyleSheet, Text, View } from 'react-native';
import { FontAwesome } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { continueWithGoogle, createAccount } from '@/components/auth/account';
import type { AuthProblem } from '@/components/auth/authMessages';
import { EntryPage, GoogleButton } from '@/components/auth/EntryPage';
import {
  checkEmail,
  checkName,
  checkNewPassword,
  passwordRules,
} from '@/components/auth/fields';
import {
  getSession,
  getSignUpDraft,
  keepSignUpDraft,
} from '@/components/session/session';
import { useTheme } from '@/components/ThemeContext';
import { Button } from '@/components/ui/Button';
import { TextField, type FieldRef } from '@/components/ui/TextField';

const TERMS_URL =
  process.env.EXPO_PUBLIC_TERMS_URL || 'https://focusspace.dev/terms.html';
const PRIVACY_URL =
  process.env.EXPO_PUBLIC_PRIVACY_URL || 'https://focusspace.dev/privacy.html';

type Problems = {
  name?: string | null;
  email?: string | null;
  password?: string | null;
};

export default function SignUp() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string }>();
  const [name, setName] = useState(() => getSignUpDraft()?.name ?? '');
  const [email, setEmail] = useState(
    () => params.email || (getSignUpDraft()?.email ?? ''),
  );
  const [password, setPassword] = useState('');
  const [problems, setProblems] = useState<Problems>({});
  // Something that has nothing to do with what was typed.
  const [isElsewhere, setIsElsewhere] = useState(false);
  const [isTaken, setIsTaken] = useState(false);
  const [busy, setBusy] = useState<'email' | 'google' | null>(null);
  const emailField = useRef<FieldRef>(null);
  const passwordField = useRef<FieldRef>(null);

  // Being called away in the middle of the form must not cost the work done.
  // An address that only came along from the sign-in page is no work yet.
  const isUntouched = !name && email === (params.email ?? '');
  useEffect(() => {
    const timer = setTimeout(() => {
      if (getSession().user) return;
      keepSignUpDraft(isUntouched ? null : { name, email });
    }, 400);
    return () => clearTimeout(timer);
  }, [name, email, isUntouched]);

  const show = (problem: AuthProblem | null) => {
    setIsElsewhere(problem?.field === 'form');
    if (!problem) return setProblems({});
    setProblems({
      [problem.field === 'email' ? 'email' : 'password']: problem.text,
    });
  };

  const run = async (
    kind: 'email' | 'google',
    work: () => Promise<AuthProblem | null>,
  ) => {
    if (busy) return;
    Keyboard.dismiss();
    setProblems({});
    setIsTaken(false);
    setBusy(kind);
    const problem = await work();
    show(problem);
    setIsTaken(problem?.isTaken === true);
    setBusy(null);
  };

  const submit = () => {
    const found = {
      name: checkName(name),
      email: checkEmail(email),
      password: checkNewPassword(password),
    };
    if (found.name || found.email || found.password) {
      setIsElsewhere(false);
      return setProblems(found);
    }
    void run('email', () => createAccount({ name, email, password }));
  };

  const goToSignIn = () => {
    keepSignUpDraft(null);
    router.dismissTo({ pathname: '/signin', params: { email: email.trim() } });
  };

  return (
    <EntryPage
      subtitle="Start cultivating your learning habits."
      logoScale={0.8}
    >
      <TextField
        label="Name"
        icon="user"
        value={name}
        onChangeText={(text) => {
          setName(text);
          setProblems((now) => ({ ...now, name: null }));
        }}
        problem={problems.name}
        autoComplete="name"
        textContentType="name"
        autoCapitalize="words"
        autoCorrect={false}
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => emailField.current?.focus()}
      />
      <TextField
        ref={emailField}
        label="Email"
        icon="envelope"
        value={email}
        onChangeText={(text) => {
          setEmail(text);
          setIsTaken(false);
          setProblems((now) => ({ ...now, email: null }));
        }}
        problem={problems.email}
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
          setProblems((now) => ({ ...now, password: null }));
        }}
        problem={problems.password}
        isWrong={!!problems.password && !isElsewhere}
        autoComplete="new-password"
        textContentType="newPassword"
        passwordRules="minlength: 8; maxlength: 128; required: lower; required: upper; required: digit; required: [-!@#$%^&*()+_=];"
        autoCapitalize="none"
        autoCorrect={false}
        returnKeyType="go"
        onSubmitEditing={submit}
      />
      <PasswordChecklist password={password} />

      <View style={styles.actions}>
        <Button
          title="Create account"
          onPress={submit}
          isBusy={busy === 'email'}
          isDisabled={busy === 'google'}
        />
        {isTaken && (
          <Button
            kind="plain"
            title="Sign in with this email"
            onPress={goToSignIn}
          />
        )}
        <GoogleButton
          onPress={() => void run('google', continueWithGoogle)}
          isBusy={busy === 'google'}
          isDisabled={busy === 'email'}
        />
      </View>

      <Agreement />
      <Button
        kind="link"
        title="Have an account? Sign in"
        onPress={goToSignIn}
      />
    </EntryPage>
  );
}

/** What the password still needs, ticked off while typing. */
function PasswordChecklist({ password }: { password: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.rules}>
      {passwordRules(password).map(({ label, isMet }) => (
        <View
          key={label}
          style={styles.rule}
          accessible
          accessibilityLabel={`${label}, ${isMet ? 'done' : 'still needed'}`}
        >
          <FontAwesome
            name={isMet ? 'check-circle' : 'circle-o'}
            size={16}
            color={isMet ? colors.successText : colors.placeholder}
            style={styles.ruleIcon}
          />
          <Text
            style={[
              styles.ruleText,
              { color: isMet ? colors.successText : colors.text },
            ]}
          >
            {label}
          </Text>
        </View>
      ))}
    </View>
  );
}

function Agreement() {
  const { colors } = useTheme();
  const link = (text: string, url: string) => (
    <Text
      style={styles.agreementLink}
      accessibilityRole="link"
      onPress={() => void Linking.openURL(url).catch(() => {})}
    >
      {text}
    </Text>
  );
  return (
    <Text style={[styles.agreement, { color: colors.text }]}>
      By creating an account you agree to the{' '}
      {link('Terms of Service', TERMS_URL)} and the{' '}
      {link('Privacy Policy', PRIVACY_URL)}.
    </Text>
  );
}

const styles = StyleSheet.create({
  rules: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    rowGap: 6,
    marginBottom: 18,
  },
  rule: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: '50%',
    paddingRight: 8,
  },
  ruleIcon: { width: 22 },
  ruleText: {
    flexShrink: 1,
    fontFamily: 'Lato_400Regular',
    fontSize: 14,
    lineHeight: 20,
  },
  actions: { gap: 12 },
  agreement: {
    fontFamily: 'Lato_400Regular',
    fontSize: 14,
    lineHeight: 24,
    textAlign: 'center',
    marginTop: 12,
  },
  agreementLink: { textDecorationLine: 'underline' },
});
