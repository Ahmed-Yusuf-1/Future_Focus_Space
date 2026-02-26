import { Text, TextProps } from './Themed';

// Convenience text wrapper that applies the SpaceMono font.
export function MonoText(props: TextProps) {
  return <Text {...props} style={[props.style, { fontFamily: 'SpaceMono' }]} />;
}
