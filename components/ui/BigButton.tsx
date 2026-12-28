import type { ReactNode } from 'react';
import { OrganicCard, organicTheme } from '../OrganicCard';
import { useTheme } from '../ThemeContext';

/** The step a page is about, in the style of the cards on Home. */
export function BigButton({
  title,
  onPress,
  icon,
  tone = 'dark',
}: {
  title: string;
  onPress: () => void;
  icon?: (color: string) => ReactNode;
  tone?: 'dark' | 'blue' | 'green';
}) {
  const { isDark, colors } = useTheme();
  const onButton = tone !== 'dark' || isDark ? colors.text : organicTheme.bone;
  const dark = isDark ? '#4A5568' : organicTheme.charcoal;
  return (
    <OrganicCard
      title={title}
      onPress={onPress}
      color={tone === 'dark' ? dark : colors[tone]}
      textColor={onButton}
      height={56}
      borderRadius={20}
      fontSize={17}
      showArrow={false}
      icon={icon?.(onButton)}
    />
  );
}
