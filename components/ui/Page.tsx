import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSession } from '../session/session';
import { useTheme } from '../ThemeContext';
import { ScrollFrame } from './ScrollFrame';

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
  /** So much under a field stays above the keyboard with it. */
  roomBelowField?: number;
  children: ReactNode;
};

/** The frame of every page behind the menu: background, title and scrolling. */
export function Page({
  tag,
  title,
  accent,
  about,
  hero,
  roomBelowField,
  children,
}: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  // The way to an account is there instead, and needs more room than the menu.
  const isGuest = useSession().stage === 'guest';

  return (
    <ScrollFrame
      contentStyle={[styles.content, { paddingTop: insets.top + 16 }]}
      roomBelowField={roomBelowField}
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
    </ScrollFrame>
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

// Titles have no line height: with large text Android enlarges it less than the
// letters, and then cuts off their tails.
const styles = StyleSheet.create({
  content: { paddingHorizontal: 24, paddingBottom: 40 },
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
    fontVariant: ['lining-nums'],
    fontSize: 34,
    includeFontPadding: false,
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
    fontVariant: ['lining-nums'],
    fontSize: 19,
    includeFontPadding: false,
  },
});
