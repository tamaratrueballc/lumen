// Shared ESLint config for packages/* and tools/*. The mobile app has its own
// config (apps/mobile/eslint.config.js) based on eslint-config-expo.
import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.turbo/**',
      'apps/**',
      'packages/types/src/database.ts',
      'tools/import-bible/sources/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.strict,
  {
    languageOptions: { globals: { ...globals.node } },
    rules: {
      // `any` needs a documented justification (eslint-disable with a reason).
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-non-null-assertion': 'off',
      'no-console': 'off',
    },
  },
);
