/**
 * OrganicCard.tsx
 *
 * A reusable pressable card component with:
 * - Customisable background colour, text, icon, and dimensions
 * - A 3D "depth" shadow layer rendered behind the card
 * - A subtle press-down animation on touch
 * - Optional directional arrow indicator
 *
 * Used throughout the app for study-method cards and settings entries.
 */
import React from 'react';
import { View, Text, StyleSheet, Pressable, DimensionValue } from 'react-native';
import Feather from '@expo/vector-icons/Feather';
import { useTheme } from './ThemeContext';

/** Shared earthy colour palette used across OrganicCard consumers. */
export const organicTheme = {
  dark: '#2C3E50',
  green: '#D4E2D4',
  beige: '#E8DCC4',
  blue: '#D0E1E8',
  charcoal: '#34495E',
  bone: '#F2F0E9',
  white: '#FFFFFF',
};

interface OrganicCardProps {
  title: string;
  subtitle?: string;
  icon?: React.ReactNode;
  color: string;
  textColor?: string;
  onPress?: () => void;
  /** The least it takes. It grows with the text size of the phone. */
  height?: number;
  width?: string | number;
  paddingVertical?: number;
  paddingHorizontal?: number;
  borderRadius?: number;
  fontSize?: number;
  showArrow?: boolean;
}

/**
 * Darkens a hex colour by a percentage amount (0–1).
 * Used to derive the 3D shadow colour from the card's background.
 */
const darkenColor = (hex: string, amount: number = 0.15): string => {
  const num = parseInt(hex.replace('#', ''), 16);
  const r = Math.max(0, (num >> 16) - Math.round(255 * amount));
  const g = Math.max(0, ((num >> 8) & 0x00ff) - Math.round(255 * amount));
  const b = Math.max(0, (num & 0x0000ff) - Math.round(255 * amount));
  return `#${(r << 16 | g << 8 | b).toString(16).padStart(6, '0')}`;
};

/** Pixel offset for the 3D shadow behind each card. */
const DEPTH = 3.5;

export const OrganicCard = ({
  title,
  subtitle,
  icon,
  color,
  textColor,
  onPress,
  height,
  width,
  paddingVertical,
  paddingHorizontal,
  borderRadius,
  fontSize,
  showArrow = true,
}: OrganicCardProps) => {
  const { colors: themeColors } = useTheme();
  const resolvedTextColor = textColor ?? themeColors.text;
  const resolvedRadius = borderRadius ?? 30;
  const shadowColor = darkenColor(color, 0.15);

  return (
    <View
      style={{
        width: (width ?? '100%') as DimensionValue,
        paddingBottom: height ? DEPTH : undefined,
        borderRadius: resolvedRadius,
      }}
    >
      <View
        style={{
          position: 'absolute',
          bottom: 0,
          right: 0,
          left: DEPTH,
          top: DEPTH,
          backgroundColor: shadowColor,
          borderRadius: resolvedRadius,
        }}
      />
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.cardContainer,
          {
            backgroundColor: color,
            minHeight: height,
            width: '100%',
            borderRadius: resolvedRadius,
            ...(paddingVertical !== undefined && { paddingVertical }),
            ...(paddingHorizontal !== undefined && { paddingHorizontal }),
            ...(!showArrow && { padding: 10 }),
            transform: [
              { translateY: pressed ? DEPTH : 0 },
              { translateX: pressed ? DEPTH : -2.5 },
            ],
          },
        ]}
      >
        <View
          style={[
            styles.cardContent,
            !icon && !showArrow ? { justifyContent: 'center', alignItems: 'center' } : undefined,
            !showArrow && icon ? { justifyContent: 'center', alignItems: 'center', padding: 0 } : undefined,
          ]}
        >
          {!showArrow && icon ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10 }}>
              {icon}
              <Text style={[styles.cardTitle, { color: resolvedTextColor, ...(fontSize !== undefined && { fontSize }) }]}>{title}</Text>
              {subtitle ? <Text style={[styles.cardSubtitle, { color: resolvedTextColor }]}>{subtitle}</Text> : null}
            </View>
          ) : (
            <>
              {(icon || showArrow) && (
                <View style={styles.cardHeader}>
                  {icon ? <View style={styles.iconContainer}>{icon}</View> : <View />}
                  {showArrow && <Feather name="arrow-up-right" size={20} color={resolvedTextColor} style={{ opacity: 0.6 }} />}
                </View>
              )}
              <View>
                <Text style={[styles.cardTitle, { color: resolvedTextColor, ...(fontSize !== undefined && { fontSize }) }]}>{title}</Text>
                {subtitle ? <Text style={[styles.cardSubtitle, { color: resolvedTextColor }]}>{subtitle}</Text> : null}
              </View>
            </>
          )}
        </View>

        <View style={styles.watermarkContainer} />
      </Pressable>
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    width: '100%',
    borderRadius: 40,
    padding: 24,
    overflow: 'hidden',
    position: 'relative',
  },
  cardContent: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  iconContainer: {
    backgroundColor: 'rgba(255,255,255,0.5)',
    padding: 12,
    borderRadius: 20,
  },
  cardTitle: {
    fontSize: 20,
    fontFamily: 'PlayfairDisplay_400Regular_Italic',
    marginBottom: 4,
  },
  cardSubtitle: {
    fontFamily: 'Lato_400Regular',
    fontSize: 14,
    opacity: 0.7,
  },
  watermarkContainer: {
    position: 'absolute',
    bottom: -20,
    right: -20,
    opacity: 0.05,
    transform: [{ rotate: '-15deg' }],
  },
});
