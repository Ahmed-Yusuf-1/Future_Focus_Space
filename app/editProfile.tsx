import { useEffect, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Feather, FontAwesome } from '@expo/vector-icons';
import { changePicture, lookAgain } from '@/components/profile/account';
import {
  EmailDialog,
  NameDialog,
  PasswordDialog,
} from '@/components/profile/ChangeDialogs';
import { Picture } from '@/components/profile/Picture';
import { useSessionUser } from '@/components/session/session';
import { useTheme } from '@/components/ThemeContext';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';
import { Page, Section } from '@/components/ui/Page';
import { LinkRow, Row } from '@/components/ui/Row';

type Dialog = 'name' | 'email' | 'password';

/** Everything about the account that can be changed, one thing at a time. */
export default function EditProfile() {
  const { colors } = useTheme();
  const user = useSessionUser();
  const [dialog, setDialog] = useState<Dialog | null>(null);
  /** A new number for every time, so that a dialog begins empty. */
  const [opened, setOpened] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  // Somebody comes back from their mail, where they have confirmed it.
  const [isWaiting, setIsWaiting] = useState(false);
  useEffect(() => {
    if (!isWaiting) return;
    const appState = AppState.addEventListener('change', (nowIn) => {
      if (nowIn === 'active') void lookAgain();
    });
    return () => appState.remove();
  }, [isWaiting]);

  const open = (which: Dialog) => () => {
    setOpened((count) => count + 1);
    setDialog(which);
  };
  const close = () => setDialog(null);

  const savePicture = async (file: Parameters<typeof changePicture>[0]) => {
    setProblem(null);
    setIsSaving(true);
    setProblem(await changePicture(file));
    setIsSaving(false);
  };
  const choosePicture = async () => {
    setProblem(null);
    try {
      const { assets } = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        // It is only ever shown small.
        quality: 0.5,
      });
      if (assets?.[0])
        await savePicture({ uri: assets[0].uri, type: assets[0].mimeType });
    } catch (error) {
      console.warn('No picture could be chosen', error);
      setProblem('Your pictures could not be opened. Please try again.');
    }
  };

  // For a moment while signing out.
  if (!user) return null;
  const hasPassword = user.providers.includes('password');
  const icon = (name: 'user' | 'envelope' | 'lock') => (
    <FontAwesome name={name} size={18} color={colors.text} />
  );

  return (
    <>
      <Page
        tag="Your Profile"
        title="Your"
        accent="details."
        about="What we call you, and how you sign in."
      >
        <Section title="Picture">
          <View style={styles.picture}>
            <Picture url={user.photoURL} size={96} />
            <View style={styles.buttons}>
              <Button
                kind="plain"
                title={
                  isSaving
                    ? 'Saving…'
                    : user.photoURL
                      ? 'Choose another'
                      : 'Choose a picture'
                }
                onPress={() => void choosePicture()}
                isBusy={isSaving}
              />
              {user.photoURL && !isSaving && (
                <Button
                  kind="link"
                  title="Remove it"
                  onPress={() => void savePicture(null)}
                />
              )}
            </View>
          </View>
          {problem && <Notice kind="bad">{problem}</Notice>}
        </Section>

        <Section title="About you">
          <LinkRow
            icon={icon('user')}
            title="Name"
            about={user.displayName ?? 'Not set yet'}
            onPress={open('name')}
          />
        </Section>

        <Section title="Signing in">
          {hasPassword ? (
            <>
              <LinkRow
                icon={icon('envelope')}
                title="Email"
                about={user.email ?? undefined}
                onPress={open('email')}
              />
              <LinkRow
                icon={icon('lock')}
                title="Password"
                about="Change it"
                onPress={open('password')}
              />
            </>
          ) : (
            <Row
              icon={<Feather name="log-in" size={20} color={colors.text} />}
              title="You sign in with Google"
              about={`${user.email}. This address comes from your Google account.`}
            />
          )}
        </Section>
      </Page>
      <NameDialog
        key={`name-${opened}`}
        name={user.displayName ?? ''}
        isOpen={dialog === 'name'}
        onClose={close}
      />
      <EmailDialog
        key={`email-${opened}`}
        email={user.email ?? ''}
        isOpen={dialog === 'email'}
        onClose={close}
        onSent={() => setIsWaiting(true)}
      />
      <PasswordDialog
        key={`password-${opened}`}
        isOpen={dialog === 'password'}
        onClose={close}
      />
    </>
  );
}

const styles = StyleSheet.create({
  picture: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  buttons: { flex: 1, gap: 4 },
});
