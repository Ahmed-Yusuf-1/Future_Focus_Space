import { useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSession } from '../session/session';
import { useTheme } from '../ThemeContext';

/** The menu button floats over the top right corner of every page. */
const MENU_BUTTON = 60;

type Props = {
  /** A word or two in the pill above the title. */
  tag: ReactNode;
  /** The part of the title in upright letters. */
  title?: string;
  /** The part of it in italics. */
  accent?: string;
  about?: string;
  /** Takes the place of the title, for a page with its own. */
  hero?: ReactNode;
  children: ReactNode;
};

/** The frame of every page behind the menu: background, title and scrolling. */
export function Page({ tag, title, accent, about, hero, children }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [isScrolled, setIsScrolled] = useState(false);
  // The way to an account is there instead, and needs more room than the menu.
  const isGuest = useSession().stage === 'guest';

  return (
    <LinearGradient
      colors={[colors.gradientStart, colors.gradientEnd]}
      style={styles.fill}
    >
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + 16 },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        scrollEventThrottle={32}
        onScroll={(event) =>
          setIsScrolled(event.nativeEvent.contentOffset.y > 12)
        }
      >
        <View style={styles.column}>
          <View style={styles.top}>
            {!isGuest && (
              <View style={[styles.tag, { borderColor: colors.tagBorder }]}>
                <Text style={[styles.tagText, { color: colors.text }]}>
                  {tag}
                </Text>
              </View>
            )}
          </View>
          {hero ?? (
            <Text
              accessibilityRole="header"
              maxFontSizeMultiplier={1.5}
              style={[styles.title, { color: colors.text }]}
            >
              {title}
              {title && accent ? ' ' : ''}
              {accent && <Text style={styles.accent}>{accent}</Text>}
            </Text>
          )}
          {about && (
            <Text style={[styles.about, { color: colors.textSecondary }]}>
              {about}
            </Text>
          )}
          {children}
        </View>
      </ScrollView>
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

/** A part of a page under its own small title. */
export function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.section}>
      <Text
        accessibilityRole="header"
        style={[styles.sectionTitle, { color: colors.text }]}
      >
        {title}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  statusBar: { position: 'absolute', top: 0, left: 0, right: 0, opacity: 0.94 },
  content: { flexGrow: 1, paddingHorizontal: 24, paddingBottom: 40 },
  // Wide screens get a readable column instead of stretched cards.
  column: { width: '100%', maxWidth: 620, alignSelf: 'center' },
  top: {
    minHeight: 40,
    paddingRight: MENU_BUTTON,
    marginBottom: 10,
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  tag: {
    borderWidth: 1,
    borderRadius: 50,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  tagText: {
    fontFamily: 'Lato_400Regular',
    fontSize: 12,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
  },
  title: {
    fontFamily: 'PlayfairDisplay_400Regular',
    fontSize: 34,
    lineHeight: 44,
  },
  accent: { fontFamily: 'PlayfairDisplay_400Regular_Italic' },
  about: {
    fontFamily: 'Lato_400Regular',
    fontSize: 16,
    lineHeight: 23,
    marginTop: 8,
  },
  section: { marginTop: 28, gap: 12 },
  sectionTitle: {
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    fontSize: 19,
    lineHeight: 26,
  },
});
