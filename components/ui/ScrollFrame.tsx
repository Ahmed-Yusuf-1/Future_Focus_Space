import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ComponentRef,
  type ReactNode,
} from 'react';
import {
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../ThemeContext';
import { useKeyboard } from './useKeyboard';

/**
 * The background and the scrolling of every page. The field that is being typed
 * in stays above the keyboard, with some room for what belongs under it.
 */
export function ScrollFrame({
  children,
  contentStyle,
  roomBelowField = 56,
}: {
  children: ReactNode;
  contentStyle: StyleProp<ViewStyle>;
  roomBelowField?: number;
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
        const below = fieldTop + fieldHeight + roomBelowField - (top + height);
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
  }, [roomBelowField]);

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
            contentContainerStyle={[styles.content, contentStyle]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            scrollEventThrottle={32}
            onScroll={(event) => {
              offset.current = event.nativeEvent.contentOffset.y;
              setIsScrolled(offset.current > 12);
            }}
          >
            {children}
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
  content: { flexGrow: 1 },
  statusBar: { position: 'absolute', top: 0, left: 0, right: 0, opacity: 0.94 },
});
