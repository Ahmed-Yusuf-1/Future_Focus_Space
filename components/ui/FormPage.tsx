import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../ThemeContext';
import { useKeyboard } from './useKeyboard';

/** Room for the line under a field, which should stay in view with it. */
const BELOW_FIELD = 56;

/** The frame of every page before Home: background, scrolling and keyboard. */
export function FormPage({
  children,
  isCentered = true,
}: {
  children: ReactNode;
  isCentered?: boolean;
}) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const isTyping = useKeyboard();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const box = useRef<ComponentRef<typeof View>>(null);
  const offset = useRef(0);
  const [isScrolled, setIsScrolled] = useState(false);

  /** Brings the field that is being typed in above the keyboard. */
  const showField = useCallback(() => {
    const field = TextInput.State.currentlyFocusedInput();
    if (!field) return;
    box.current?.measureInWindow((_x, top, _w, height) => {
      field.measureInWindow((_fx, fieldTop, _fw, fieldHeight) => {
        const below = fieldTop + fieldHeight + BELOW_FIELD - (top + height);
        const above = top + 28 - fieldTop;
        if (below > 0)
          scroll.current?.scrollTo({
            y: offset.current + below,
            animated: true,
          });
        else if (above > 0)
          scroll.current?.scrollTo({
            y: offset.current - above,
            animated: true,
          });
      });
    });
  }, []);

  useEffect(() => {
    if (!isTyping) return;
    // After the page has shrunk and the logo has made room.
    const timer = setTimeout(showField, 320);
    return () => clearTimeout(timer);
  }, [isTyping, showField]);

  return (
    <LinearGradient
      colors={[colors.gradientStart, colors.gradientEnd]}
      style={styles.fill}
    >
      <KeyboardAvoidingView behavior="padding" style={styles.fill}>
        <View ref={box} style={styles.fill} collapsable={false}>
          <ScrollView
            ref={scroll}
            contentContainerStyle={[
              styles.content,
              { paddingTop: insets.top + 12 },
              isCentered && styles.centered,
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={32}
            onScroll={(event) => {
              offset.current = event.nativeEvent.contentOffset.y;
              setIsScrolled(offset.current > 12);
            }}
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
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
      {/* Keeps scrolled text from running through the clock. */}
      {isScrolled && (
        <View
          pointerEvents="none"
          style={[
            styles.statusBar,
            { height: insets.top, backgroundColor: colors.gradientStart },
          ]}
        />
      )}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  statusBar: { position: 'absolute', top: 0, left: 0, right: 0, opacity: 0.94 },
  content: { flexGrow: 1, paddingHorizontal: 28, paddingBottom: 24 },
  centered: { justifyContent: 'center' },
  // Wide screens get a readable column instead of stretched fields.
  column: { width: '100%', maxWidth: 440, alignSelf: 'center' },
});
