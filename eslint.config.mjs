import expoConfig from 'eslint-config-expo/flat.js';
import { defineConfig } from 'eslint/config';
import globals from 'globals';

export default defineConfig([
  expoConfig,
  {
    files: ['**/__tests__/**/*.{js,jsx,ts,tsx}'],
    languageOptions: {
      globals: globals.jest,
    },
  },
]);
