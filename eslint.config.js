import jsdoc from 'eslint-plugin-jsdoc';
import tseslint from 'typescript-eslint';

/** Forbids imports that would let one layer reach into another it must not know about. */
const layer = (files, banned) => ({
  files,
  rules: {
    'no-restricted-imports': [
      'error',
      { patterns: banned.map(([group, message]) => ({ group, message })) },
    ],
  },
});

export default tseslint.config(
  { ignores: ['dist', 'coverage', '.stryker-tmp', 'public', 'node_modules', 'test-results', 'playwright-report', '**/.wrangler'] },
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: { allowDefaultProject: ['*.config.js'] },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      eqeqeq: 'error',
      '@typescript-eslint/no-unused-vars': ['error', { varsIgnorePattern: '^_', argsIgnorePattern: '^_' }],
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      '@typescript-eslint/switch-exhaustiveness-check': ['error', { considerDefaultExhaustiveForUnions: true }],
      '@typescript-eslint/consistent-type-imports': 'error',
    },
  },
  { files: ['*.config.js'], ...tseslint.configs.disableTypeChecked },
  layer(['src/core/**'], [
    [['phaser', 'phaser/*'], 'core holds rules only: no Phaser.'],
    [['**/content/**', '**/game/**', '**/platform/**', '**/tools/**'], 'core depends on nothing else.'],
  ]),
  layer(['src/content/**'], [
    [['phaser', '**/game/**', '**/platform/**'], 'content may use core types only.'],
  ]),
  layer(['src/platform/**'], [
    [['**/game/**', '**/content/**'], 'platform wraps the browser and knows nothing about the game screens.'],
  ]),
  layer(['src/game/presenters/**'], [
    [['phaser', '**/scenes/**', '**/ui/**'], 'presenters are plain classes, tested without a browser.'],
  ]),
  {
    files: ['src/core/**', 'src/game/presenters/**', 'src/platform/**'],
    plugins: { jsdoc },
    rules: {
      'jsdoc/require-jsdoc': [
        'error',
        {
          publicOnly: true,
          require: { ClassDeclaration: true, FunctionDeclaration: true, MethodDefinition: true },
          contexts: ['TSInterfaceDeclaration', 'TSTypeAliasDeclaration'],
          checkConstructors: false,
        },
      ],
      'jsdoc/require-description': 'error',
    },
  },
);
