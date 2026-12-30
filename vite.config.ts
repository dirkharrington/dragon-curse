import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

import { contentPlugin } from './tools/vite/contentPlugin.ts';
import { offlinePlugin } from './tools/vite/offlinePlugin.ts';
import { smallPhaser } from './tools/vite/smallPhaser.ts';

const ALL = { lines: 100, branches: 100, functions: 100, statements: 100 };

/** GitHub runs the tests in parts. No part reaches every line, so the limits count once all are put together. */
const isPart = process.argv.some((argument) => argument.startsWith('--shard'));

export default defineConfig({
  // Relative paths, so that a build runs from any folder of any site.
  base: './',
  plugins: [smallPhaser(), contentPlugin(), offlinePlugin()],
  build: {
    target: 'es2023',
    chunkSizeWarningLimit: 5000,
    // The licences of others that are part of the game ask to be handed on with it.
    license: { fileName: 'licences-of-others.md' },
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'unit',
          environment: 'node',
          // The limits only end a test that hangs. The robot plays the whole game in some of
          // them, and the machines of GitHub are sometimes half as fast as on other days.
          testTimeout: 120_000,
          include: ['tests/{unit,property,content}/**/*.test.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'browser',
          testTimeout: 45_000,
          include: ['tests/browser/**/*.test.ts'],
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
            viewport: { width: 800, height: 480 },
            screenshotFailures: false,
          },
        },
      },
    ],
    coverage: {
      provider: 'v8',
      include: ['src/**/*.ts', 'service/**/*.ts', 'tools/**/*.ts'],
      exclude: ['src/main.ts', 'src/worker.ts', '**/*.d.ts', 'tools/build-*.ts', 'tools/check-*.ts'],
      reporter: ['text', 'html', 'json-summary'],
      thresholds: isPart
        ? {}
        : {
            'src/core/**': ALL,
            'src/content/**': ALL,
            'src/platform/**': ALL,
            'src/game/presenters/**': ALL,
            'service/**': ALL,
            'tools/**': ALL,
            'src/game/{scenes,ui}/**': { lines: 90, branches: 90, functions: 90, statements: 90 },
          },
    },
  },
});
