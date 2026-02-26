// Shared tint values used by light/dark theme objects.
const tintColorLight = '#2f95dc';
const tintColorDark = '#fff';

// App-wide fallback color palette for themed components.
export default {
  light: {
    text: '#000',
    background: '#fff',
    tint: tintColorLight,
    tabIconDefault: '#ccc',
    tabIconSelected: tintColorLight,
  },
  dark: {
    text: '#fff',
    background: '#000',
    tint: tintColorDark,
    tabIconDefault: '#ccc',
    tabIconSelected: tintColorDark,
  },
};
