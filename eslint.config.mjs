import expoConfig from 'eslint-config-expo/flat.js';
import { defineConfig } from 'eslint/config';
import globals from 'globals';

export default defineConfig([
  expoConfig,
  {
    // TypeScript already checks these names, and the rule misreads the way
    // Expo builds its packages (it cannot see enums such as AndroidImportance).
    files: ['**/*.{ts,tsx}'],
    rules: { 'import/namespace': 'off' },
  },
  {
    files: ['**/__tests__/**/*.{js,jsx,ts,tsx}'],
    languageOptions: {
      globals: globals.jest,
    },
  },
]);
