import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableWithoutFeedback,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import Feather from '@expo/vector-icons/Feather';
import * as ImagePicker from 'expo-image-picker';
import { OrganicCard, organicTheme } from '@/components/OrganicCard';
import { useFonts, PlayfairDisplay_400Regular, PlayfairDisplay_400Regular_Italic } from '@expo-google-fonts/playfair-display';
import { Lato_400Regular } from '@expo-google-fonts/lato';
import { refreshUser, useSessionUser } from '@/components/session/session';
import { useTheme } from '../components/ThemeContext';
import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  updateEmail,
  updatePassword,
  updateProfile,
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import { getDownloadURL, ref, uploadBytes } from 'firebase/storage';
import { auth, db, storage, storageAppspotFallback } from '../firebase/firebaseConfig';
import { emailregex, passwordregex } from '@/components/regex';

// Allows common real-name characters while preventing overly long names.
const nameRegex = /^[a-zA-Z\s'-]{1,50}$/;

// Profile management screen for updating display name, email, password, and avatar.
export default function EditProfile() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isDark, colors } = useTheme();

  const [fontsLoaded] = useFonts({
    PlayfairDisplay_400Regular,
    PlayfairDisplay_400Regular_Italic,
    Lato_400Regular,
  });

  const user = useSessionUser();

  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [photoURL, setPhotoURL] = useState(user?.photoURL ?? '');
  const [selectedImageUri, setSelectedImageUri] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [saving, setSaving] = useState(false);

  const hasPasswordProvider = user?.providers.includes('password') ?? false;

  const previewImageUri = selectedImageUri || photoURL || user?.photoURL || '';

  // Converts a local image URI into a Blob so Firebase Storage can upload it.
  const uriToBlob = (uri: string): Promise<Blob> =>
    new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.onload = () => resolve(xhr.response);
      xhr.onerror = () => reject(new Error('Could not read selected image file.'));
      xhr.responseType = 'blob';
      xhr.open('GET', uri, true);
      xhr.send(null);
    });

  // Opens gallery picker and stores a local URI preview for the new profile image.
  const handlePickProfilePhoto = async () => {
    setError('');
    setSuccess('');

    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      setError('We need gallery permission to let you choose a profile picture.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
      aspect: [1, 1],
    });

    if (!result.canceled && result.assets?.length) {
      const pickedUri = result.assets[0].uri;
      setSelectedImageUri(pickedUri);
      setPhotoURL(pickedUri);
    }
  };

  // Uploads selected profile image to Firebase Storage and returns a public download URL.
  const uploadProfileImage = async (uid: string, localUri: string): Promise<string> => {
    const primaryBucket = (storage.app.options as { storageBucket?: string }).storageBucket;
    if (!primaryBucket) {
      const configError = new Error('Missing Firebase storage bucket configuration.') as Error & {
        code?: string;
      };
      configError.code = 'storage/invalid-default-bucket';
      throw configError;
    }

    const blob = await uriToBlob(localUri);

    const fileExtensionMatch = localUri.match(/\.([a-zA-Z0-9]+)(?:\?|$)/);
    const extension = (fileExtensionMatch?.[1] || 'jpg').toLowerCase();
    const normalizedExtension = extension === 'jpeg' ? 'jpg' : extension;
    const contentType = (blob as any).type || `image/${normalizedExtension === 'jpg' ? 'jpeg' : normalizedExtension}`;

    const objectPath = `profilePictures/${uid}/${Date.now()}.${normalizedExtension}`;

    const uploadWithStorage = async (storageInstance: typeof storage) => {
      const fileRef = ref(storageInstance, objectPath);
      await uploadBytes(fileRef, blob, { contentType });
      return getDownloadURL(fileRef);
    };

    let downloadUrl: string;
    try {
      downloadUrl = await uploadWithStorage(storage);
    } catch (primaryUploadError: any) {
      if (primaryUploadError?.code === 'storage/unknown' && storageAppspotFallback) {
        downloadUrl = await uploadWithStorage(storageAppspotFallback as any);
      } else {
        throw primaryUploadError;
      }
    }

    if (typeof (blob as any).close === 'function') {
      (blob as any).close();
    }

    return downloadUrl;
  };

  // Validates form inputs, reauthenticates when required, and persists profile changes.
  const handleSave = async () => {
    Keyboard.dismiss();
    setError('');
    setSuccess('');

    const activeUser = auth.currentUser;
    if (!activeUser) {
      setError('You are not signed in. Please sign in and try again.');
      return;
    }

    const trimmedName = displayName.trim();
    const trimmedEmail = email.trim();
    const trimmedPhotoURL = photoURL.trim();

    if (!trimmedName) {
      setError('Please enter your full name.');
      return;
    }

    if (!nameRegex.test(trimmedName)) {
      setError('Name can only contain letters, spaces, hyphens, and apostrophes (max 50 chars).');
      return;
    }

    if (!trimmedEmail || !emailregex.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    const wantsPasswordUpdate = Boolean(newPassword || confirmPassword);

    if (wantsPasswordUpdate) {
      if (newPassword.length < 8 || !passwordregex.test(newPassword)) {
        setError('New password must be at least 8 characters and include uppercase, lowercase, number, and special character.');
        return;
      }
      if (newPassword !== confirmPassword) {
        setError('New password and confirmation password do not match.');
        return;
      }
    }

    const emailChanged = trimmedEmail.toLowerCase() !== (activeUser.email ?? '').toLowerCase();
    const nameChanged = trimmedName !== (activeUser.displayName ?? '');
    try {
      setSaving(true);

      let resolvedPhotoURL = trimmedPhotoURL;
      if (selectedImageUri) {
        resolvedPhotoURL = await uploadProfileImage(activeUser.uid, selectedImageUri);
      }

      const photoChanged = resolvedPhotoURL !== (activeUser.photoURL ?? '');

      if (!emailChanged && !nameChanged && !photoChanged && !wantsPasswordUpdate) {
        setSaving(false);
        setError('No changes found to save.');
        return;
      }

      if ((emailChanged || wantsPasswordUpdate) && hasPasswordProvider) {
        if (!currentPassword) {
          setSaving(false);
          setError('Enter your current password to update email or password.');
          return;
        }

        if (!activeUser.email) {
          setSaving(false);
          setError('Unable to verify your current account email. Please sign in again.');
          return;
        }

        const credential = EmailAuthProvider.credential(activeUser.email, currentPassword);
        await reauthenticateWithCredential(activeUser, credential);
      }

      if (nameChanged || photoChanged) {
        await updateProfile(activeUser, {
          displayName: trimmedName,
          photoURL: resolvedPhotoURL || null,
        });
      }

      if (emailChanged) {
        await updateEmail(activeUser, trimmedEmail);
      }

      if (wantsPasswordUpdate) {
        await updatePassword(activeUser, newPassword);
      }

      await setDoc(
        doc(db, 'users', activeUser.uid),
        {
          displayName: trimmedName,
          email: trimmedEmail,
          photoURL: resolvedPhotoURL || null,
          updatedAt: new Date(),
        },
        { merge: true }
      );

      await activeUser.reload();
      refreshUser();

      setSuccess('Your profile has been updated successfully.');
      setPhotoURL(resolvedPhotoURL);
      setSelectedImageUri(null);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (saveError: any) {
      const code = saveError?.code as string | undefined;
      const serverResponse =
        saveError?.customData?.serverResponse || saveError?.serverResponse || saveError?.response || null;

      console.error('Profile update error:', {
        code,
        message: saveError?.message,
        serverResponse,
      });

      if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
        setError('Current password is incorrect. Please try again.');
      } else if (code === 'auth/requires-recent-login') {
        setError('For security, please sign out and sign in again before making this change.');
      } else if (code === 'auth/email-already-in-use') {
        setError('This email is already in use by another account.');
      } else if (code === 'auth/invalid-email') {
        setError('The email address is invalid.');
      } else if (code === 'auth/weak-password') {
        setError('Your new password is too weak. Choose a stronger one.');
      } else if (code === 'storage/unauthorized') {
        setError('Image upload is blocked by Firebase Storage rules. Please check permissions and try again.');
      } else if (code === 'storage/bucket-not-found' || code === 'storage/invalid-default-bucket') {
        setError('Firebase Storage is not configured correctly. Check EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET.');
      } else if (code === 'storage/canceled') {
        setError('Image upload was canceled. Please choose an image and try again.');
      } else if (code === 'storage/retry-limit-exceeded') {
        setError('Image upload timed out. Check your internet connection and try again.');
      } else if (code === 'storage/unknown') {
        const responseText = typeof serverResponse === 'string' ? serverResponse : '';
        if (/permission|unauthorized|denied/i.test(responseText)) {
          setError('Image upload is blocked by Firebase Storage rules. Please allow authenticated uploads for your profilePictures path.');
        } else if (/bucket|not found|invalid/i.test(responseText)) {
          setError('Firebase Storage bucket configuration looks invalid. Verify EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET and restart Expo.');
        } else {
          setError('Image upload failed with an unknown storage error. Please check your Firebase Storage rules and bucket setup.');
        }
      } else {
        setError('Could not update your profile right now. Please try again.');
      }
    } finally {
      setSaving(false);
    }
  };

  if (!fontsLoaded) {
    return null;
  }

  if (!user) {
    return (
      <LinearGradient colors={[colors.gradientStart, colors.gradientEnd]} style={styles.container}>
        <View style={[styles.emptyState, { paddingTop: insets.top + 40 }]}> 
          <Text style={[styles.emptyTitle, { color: colors.text }]}>You are not signed in.</Text>
          <Text style={[styles.emptySubtitle, { color: colors.text }]}>Sign in to edit your profile information.</Text>
          <View style={{ width: '100%', marginTop: 15 }}>
            <OrganicCard
              title="Back to Sign In"
              onPress={() => router.replace('/signin')}
              color={isDark ? '#4A5568' : organicTheme.charcoal}
              textColor={isDark ? colors.text : organicTheme.bone}
              height={52}
              borderRadius={22}
              fontSize={17}
              showArrow={false}
              paddingVertical={0}
            />
          </View>
        </View>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={[colors.gradientStart, colors.gradientEnd]} style={styles.container}>
      <StatusBar barStyle={colors.statusBar as any} />
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss}>
          <ScrollView
            style={styles.scrollView}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: 10 }}
          >
            <View style={[styles.headerSection, { paddingTop: insets.top + 20 }]}>
              <View style={[styles.tagContainer, { borderColor: colors.tagBorder }]}>
                <Text style={[styles.tagText, { color: colors.text }]}>Edit Profile</Text>
              </View>
              <Text style={[styles.heroTitle, { color: colors.text }]}>
                Update your
                <Text style={styles.heroTitleItalic}> details</Text>
              </Text>
              <Text style={[styles.heroSubtitle, { color: colors.text }]}>
                Keep your account information current and secure.
              </Text>
            </View>

            {error ? (
              <View style={[styles.errorContainer, isDark && { backgroundColor: 'rgba(192, 57, 43, 0.15)', borderColor: 'rgba(192, 57, 43, 0.3)' }]}>
                <Text style={[styles.errorText, isDark && { color: '#E74C3C' }]}>{error}</Text>
              </View>
            ) : null}

            {success ? (
              <View style={[styles.successContainer, isDark && { backgroundColor: 'rgba(39, 174, 96, 0.15)', borderColor: 'rgba(39, 174, 96, 0.3)' }]}>
                <Text style={[styles.successText, isDark && { color: '#2ECC71' }]}>{success}</Text>
              </View>
            ) : null}

            <View style={styles.sectionContainer}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Basic Information</Text>

              <View style={styles.photoSection}>
                <View style={[styles.photoPreviewWrap, { backgroundColor: colors.card, borderColor: colors.cardBorder }]}>
                  {previewImageUri ? (
                    <Image source={{ uri: previewImageUri }} style={styles.photoPreview} />
                  ) : (
                    <Feather name="user" size={38} color={colors.text} />
                  )}
                </View>
                <View style={{ flex: 1 }}>
                  <OrganicCard
                    title="Choose from Gallery"
                    onPress={handlePickProfilePhoto}
                    color={colors.blue}
                    height={48}
                    borderRadius={18}
                    fontSize={14}
                    showArrow={false}
                    icon={<Feather name="image" size={16} color={isDark ? colors.text : organicTheme.dark} />}
                    paddingVertical={0}
                  />
                </View>
              </View>

              <View style={[styles.inputContainer, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
                <Feather name="user" size={16} color={colors.text} style={styles.inputIcon} />
                <TextInput
                  value={displayName}
                  onChangeText={setDisplayName}
                  placeholder="Full Name"
                  placeholderTextColor={colors.placeholder}
                  style={[styles.input, { color: colors.text }]}
                />
              </View>

              <View style={[styles.inputContainer, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
                <Feather name="mail" size={16} color={colors.text} style={styles.inputIcon} />
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Email"
                  placeholderTextColor={colors.placeholder}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  style={[styles.input, { color: colors.text }]}
                />
              </View>

              <View style={[styles.inputContainer, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
                <Feather name="image" size={16} color={colors.text} style={styles.inputIcon} />
                <TextInput
                  value={photoURL}
                  onChangeText={setPhotoURL}
                  placeholder="Photo URL (optional)"
                  placeholderTextColor={colors.placeholder}
                  autoCapitalize="none"
                  style={[styles.input, { color: colors.text }]}
                />
              </View>
            </View>

            <View style={styles.sectionContainer}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Security</Text>

              <View style={[styles.inputContainer, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
                <Feather name="shield" size={16} color={colors.text} style={styles.inputIcon} />
                <TextInput
                  value={currentPassword}
                  onChangeText={setCurrentPassword}
                  placeholder="Current Password (required for email/password changes)"
                  placeholderTextColor={colors.placeholder}
                  secureTextEntry
                  style={[styles.input, { color: colors.text }]}
                />
              </View>

              <View style={[styles.inputContainer, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
                <Feather name="lock" size={16} color={colors.text} style={styles.inputIcon} />
                <TextInput
                  value={newPassword}
                  onChangeText={setNewPassword}
                  placeholder="New Password (optional)"
                  placeholderTextColor={colors.placeholder}
                  secureTextEntry
                  style={[styles.input, { color: colors.text }]}
                />
              </View>

              <View style={[styles.inputContainer, { backgroundColor: colors.inputBg, borderColor: colors.inputBorder }]}>
                <Feather name="check-circle" size={16} color={colors.text} style={styles.inputIcon} />
                <TextInput
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Confirm New Password"
                  placeholderTextColor={colors.placeholder}
                  secureTextEntry
                  style={[styles.input, { color: colors.text }]}
                />
              </View>

              {!hasPasswordProvider ? (
                <Text style={[styles.helperText, { color: colors.text }]}>
                  You signed in with a provider account. If email or password update fails, sign in again and retry.
                </Text>
              ) : null}
            </View>

            <View style={styles.actionSection}>
              {saving ? (
                <ActivityIndicator size="large" color={colors.text} />
              ) : (
                <OrganicCard
                  title="Save Changes"
                  onPress={handleSave}
                  color={isDark ? '#4A5568' : organicTheme.charcoal}
                  textColor={isDark ? colors.text : organicTheme.bone}
                  height={54}
                  borderRadius={24}
                  fontSize={19}
                  showArrow={false}
                  paddingVertical={0}
                />
              )}

              <View style={{ marginTop: 10 }}>
                <OrganicCard
                  title="Back to Profile"
                  onPress={() => router.back()}
                  color={colors.green}
                  height={52}
                  borderRadius={22}
                  fontSize={17}
                  showArrow={false}
                  paddingVertical={0}
                />
              </View>
            </View>
          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  headerSection: {
    paddingHorizontal: 24,
    paddingBottom: 12,
  },
  tagContainer: {
    borderWidth: 1,
    borderColor: 'rgba(44, 62, 80, 0.1)',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 50,
    marginBottom: 12,
  },
  tagText: {
    fontSize: 12,
    fontFamily: 'Lato_400Regular',
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    color: organicTheme.dark,
  },
  heroTitle: {
    fontSize: 38,
    fontFamily: 'PlayfairDisplay_400Regular',
    color: organicTheme.dark,
    lineHeight: 48,
  },
  heroTitleItalic: {
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    fontSize: 38,
  },
  heroSubtitle: {
    fontSize: 15,
    fontFamily: 'Lato_400Regular',
    color: organicTheme.dark,
    opacity: 0.6,
    marginTop: 8,
    lineHeight: 22,
  },
  sectionContainer: {
    paddingHorizontal: 24,
    paddingTop: 18,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    color: organicTheme.dark,
    marginBottom: 12,
  },
  photoSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  photoPreviewWrap: {
    width: 66,
    height: 66,
    borderRadius: 33,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderWidth: 1,
    borderColor: 'rgba(44, 62, 80, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  photoPreview: {
    width: '100%',
    height: '100%',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
    borderWidth: 1,
    borderColor: 'rgba(44, 62, 80, 0.12)',
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 52,
    marginBottom: 8,
  },
  inputIcon: {
    marginRight: 12,
    opacity: 0.55,
  },
  input: {
    flex: 1,
    fontFamily: 'Lato_400Regular',
    fontSize: 15,
    color: organicTheme.dark,
  },
  helperText: {
    fontFamily: 'Lato_400Regular',
    fontSize: 12,
    color: organicTheme.dark,
    opacity: 0.65,
    marginTop: 4,
    lineHeight: 18,
  },
  actionSection: {
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  errorContainer: {
    marginHorizontal: 24,
    backgroundColor: 'rgba(192, 57, 43, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(192, 57, 43, 0.2)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginTop: 8,
  },
  errorText: {
    color: '#922B21',
    fontFamily: 'Lato_400Regular',
    fontSize: 13,
  },
  successContainer: {
    marginHorizontal: 24,
    backgroundColor: 'rgba(39, 174, 96, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(39, 174, 96, 0.2)',
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginTop: 8,
  },
  successText: {
    color: '#1E8449',
    fontFamily: 'Lato_400Regular',
    fontSize: 13,
  },
  emptyState: {
    flex: 1,
    paddingHorizontal: 24,
  },
  emptyTitle: {
    fontSize: 30,
    fontFamily: 'PlayfairDisplay_400Regular',
    color: organicTheme.dark,
  },
  emptySubtitle: {
    fontSize: 15,
    fontFamily: 'Lato_400Regular',
    color: organicTheme.dark,
    opacity: 0.65,
    marginTop: 8,
  },
});
