import { useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useTheme } from '../ThemeContext';

/** The profile picture, or a sign for a person when there is none. */
export function Picture({ url, size }: { url: string | null; size: number }) {
  const { colors } = useTheme();
  // Without a connection it may not load. Another one is tried again.
  const [broken, setBroken] = useState<string | null>(null);
  return (
    <View
      style={[
        styles.frame,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colors.iconBadge,
          borderColor: colors.cardBorder,
        },
      ]}
    >
      {url && url !== broken ? (
        <Image
          source={{ uri: url }}
          onError={() => setBroken(url)}
          accessibilityIgnoresInvertColors
          style={styles.image}
        />
      ) : (
        <Feather name="user" size={size * 0.45} color={colors.text} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: { width: '100%', height: '100%' },
});
