import type { ReactNode } from 'react';
import { Keyboard, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ScrollFrame } from './ScrollFrame';

/** The frame of every page before Home: background, scrolling and keyboard. */
export function FormPage({
  children,
  isCentered = true,
}: {
  children: ReactNode;
  isCentered?: boolean;
}) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollFrame
      contentStyle={[
        styles.content,
        { paddingTop: insets.top + 12 },
        isCentered && styles.centered,
      ]}
    >
      {/* Tapping beside the form closes the keyboard. */}
      <Pressable
        style={styles.column}
        onPress={Keyboard.dismiss}
        accessible={false}
        focusable={false}
      >
        {children}
      </Pressable>
    </ScrollFrame>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 28, paddingBottom: 24 },
  centered: { justifyContent: 'center' },
  // Wide screens get a readable column instead of stretched fields.
  column: { width: '100%', maxWidth: 440, alignSelf: 'center' },
});
