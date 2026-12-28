import { useState } from 'react';
import { Alert, Linking } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { auth } from '@/firebase/firebaseConfig';
import { deleteAccountAndData } from '@/components/server/calls';
import { explainServerProblem } from '@/components/server/serverProblem';
import { forgetDeletedAccount } from '@/components/session/session';
import { useTheme } from '@/components/ThemeContext';
import { Page, Section } from '@/components/ui/Page';
import { LinkRow } from '@/components/ui/Row';

const PRIVACY_POLICY_URL = 'https://focusspace.dev/privacy.html';
const TERMS_URL = 'https://focusspace.dev/terms.html';

export default function PrivacySecurity() {
  const { colors } = useTheme();
  const [isDeleting, setIsDeleting] = useState(false);
  const icon = { size: 20, color: colors.text };

  const openInBrowser = (url: string) => {
    Linking.openURL(url).catch(() =>
      Alert.alert(
        'Could not open your browser',
        `You can read this page at ${url}`,
      ),
    );
  };

  const runAccountDeletion = async () => {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      Alert.alert(
        'Not signed in',
        'You need to be signed in to delete your account.',
      );
      return;
    }

    setIsDeleting(true);

    try {
      await deleteAccountAndData({});

      // Only this account's data. Somebody else may use the app on this phone.
      await forgetDeletedAccount();

      Alert.alert(
        'Account deleted',
        'Your account and associated app data have been permanently deleted.',
      );
    } catch (error) {
      Alert.alert(
        'Your account is still here',
        explainServerProblem(
          error,
          'We could not delete your account right now. Please try again shortly.',
        ),
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const confirmAccountDeletion = () => {
    Alert.alert(
      'Delete account and data?',
      'This deletes your profile, picture, study history, invitations and everything on this phone that belongs to your account. It cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            runAccountDeletion();
          },
        },
      ],
    );
  };

  return (
    <Page
      tag="Legal"
      title="Privacy"
      accent="& Security"
      about="Understand how your data and account are handled."
    >
      <Section title="Documents">
        <LinkRow
          icon={<Feather name="shield" {...icon} />}
          title="Privacy Policy"
          about="How personal data is collected, used, and protected"
          opens="browser"
          onPress={() => openInBrowser(PRIVACY_POLICY_URL)}
        />
        <LinkRow
          icon={<Feather name="file-text" {...icon} />}
          title="Terms of Service"
          about="Usage terms, responsibilities, and service expectations"
          opens="browser"
          onPress={() => openInBrowser(TERMS_URL)}
        />
      </Section>
      <Section title="Your account">
        <LinkRow
          icon={<Feather name="trash-2" {...icon} />}
          title="Delete Account & Data"
          about="Permanently remove your account and all associated app data"
          isBusy={isDeleting}
          onPress={confirmAccountDeletion}
        />
      </Section>
    </Page>
  );
}
