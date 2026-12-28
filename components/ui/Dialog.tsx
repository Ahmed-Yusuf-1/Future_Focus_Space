import type { ReactNode } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../ThemeContext';

/**
 * A question or a small form in front of the page. Back and a tap beside it
 * close it. It scrolls when the text is large or the keyboard is open.
 */
export function Dialog({
  isOpen,
  onClose,
  title,
  children,
  actions,
}: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children?: ReactNode;
  /** The buttons. They stay in view while the rest scrolls. */
  actions: ReactNode;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  /** While somebody writes, this only puts the keyboard away. */
  const goBack = () => (Keyboard.isVisible() ? Keyboard.dismiss() : onClose());
  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={goBack}
    >
      <KeyboardAvoidingView
        behavior="padding"
        style={[
          styles.around,
          { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 },
        ]}
      >
        <Pressable
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: colors.modalOverlay },
          ]}
          onPress={goBack}
          accessible={false}
          importantForAccessibility="no"
        />
        <View
          accessibilityViewIsModal
          onAccessibilityEscape={onClose}
          style={[
            styles.panel,
            {
              backgroundColor: colors.gradientEnd,
              borderColor: colors.cardBorder,
            },
          ]}
        >
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.content}
            keyboardShouldPersistTaps="handled"
          >
            <Text
              accessibilityRole="header"
              maxFontSizeMultiplier={1.6}
              style={[styles.title, { color: colors.text }]}
            >
              {title}
            </Text>
            {children}
          </ScrollView>
          <View style={styles.actions}>{actions}</View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  around: { flex: 1, justifyContent: 'center', paddingHorizontal: 20 },
  panel: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '100%',
    alignSelf: 'center',
    borderRadius: 24,
    borderWidth: 1,
    paddingVertical: 20,
  },
  scroll: { flexGrow: 0 },
  content: { paddingHorizontal: 20, gap: 14 },
  title: {
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    fontVariant: ['lining-nums'],
    fontSize: 24,
    includeFontPadding: false,
  },
  actions: { paddingHorizontal: 20, paddingTop: 18, gap: 8 },
});
