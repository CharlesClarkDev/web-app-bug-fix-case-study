import tseslint from 'typescript-eslint';

const configuration = tseslint.config(
  ...tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
  { ignores: ['.next/**', 'coverage/**', 'node_modules/**', 'playwright-report/**', 'test-results/**', 'next-env.d.ts'] },
);

export default configuration;
