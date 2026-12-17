import { defineConfig } from 'eslint/config';
import globals from 'globals';
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import eslintPluginPrettierRecommended from 'eslint-plugin-prettier/recommended';

// test cases (and their helpers) that are still JavaScript: only checked for what would break them under vitest, not for style
const LEGACY_TEST_JS = ['test/**/*.js'];
// `expect(x)` without a matcher checks nothing, but still counts as an assertion
const NO_BARE_EXPECT = [
  'error',
  { selector: "ExpressionStatement > CallExpression[callee.name='expect']", message: 'expect() needs a matcher, e.g. expect(x).toBe(y).' },
  { selector: "ExpressionStatement > MemberExpression[object.callee.name='expect']", message: 'Call the matcher, e.g. expect(x).toBeDefined().' },
];

export default defineConfig([
  { ignores: ['dist', 'docs', 'examples', 'scripts', 'vendor'] },
  {
    files: ['**/*.{js,mjs,cjs,ts,mts,cts}'],
    ignores: LEGACY_TEST_JS,
    plugins: { js },
    extends: ['js/recommended', tseslint.configs.recommended, eslintPluginPrettierRecommended],
    languageOptions: { globals: globals.browser },
    rules: {
      // ------------------ general ------------------ //
      eqeqeq: 'warn',

      // ------------------ typescript ------------------
      '@typescript-eslint/no-explicit-any': 'warn',
      'no-restricted-imports': [
        'error',
        {
          patterns: ['.*'],
        },
      ],
    },
  },
  {
    files: ['test/**/*.{ts,mts,cts}'],
    languageOptions: {
      globals: { ...globals.node, ...globals.vitest },
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      // an un-awaited promise lets a test finish before its checks run
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/await-thenable': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      'no-restricted-syntax': NO_BARE_EXPECT,
      'no-restricted-imports': [
        'error',
        {
          paths: [
            {
              name: 'vitest',
              importNames: ['expect'],
              message: 'Use the global expect: the parity check (test/setup/parity.ts) only counts that one.',
            },
          ],
        },
      ],
    },
  },
  // the setup and parity code wraps vitest's own expect
  { files: ['test/setup/**', 'test/parity/**'], rules: { 'no-restricted-imports': 'off' } },
  {
    files: LEGACY_TEST_JS,
    languageOptions: {
      // vitest loads the test cases as strict ES modules
      sourceType: 'module',
      globals: { ...globals.node, ...globals.vitest, ...globals.jasmine, require: 'readonly', module: 'readonly', exports: 'writable' },
    },
    rules: {
      // an undeclared variable throws in strict mode
      'no-undef': 'error',
      // a describe inside a loop runs after the loop has finished, so it would read the loop's last values
      'no-loop-func': 'error',
      'no-restricted-syntax': NO_BARE_EXPECT,
    },
  },
]);
