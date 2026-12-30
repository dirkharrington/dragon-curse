import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;

const DESKTOP = { width: 1152, height: 648 };
const JOURNEYS = ['adventure', 'hearthmere', 'keys', 'loading', 'map', 'report'].map((name) => `**/${name}.spec.ts`);

/**
 * Firefox and the engine of Safari play a few journeys that touch everything
 * once. They are only installed on GitHub, which asks for them. Pictures are
 * compared in Chromium only, because every browser draws letters differently.
 */
const OTHER_BROWSERS =
  process.env['OTHER_BROWSERS'] === undefined
    ? []
    : [
        { name: 'firefox', testMatch: JOURNEYS, use: { ...devices['Desktop Firefox'], viewport: DESKTOP } },
        {
          name: 'webkit',
          testMatch: JOURNEYS,
          use: { ...devices['Desktop Safari'], viewport: DESKTOP, deviceScaleFactor: 1 },
        },
        {
          name: 'iphone',
          testMatch: '**/phone.spec.ts',
          ignoreSnapshots: true,
          use: { ...devices['iPhone 14'] },
        },
      ];

export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'test-results',
  snapshotPathTemplate: 'tests/e2e/pictures/{arg}{ext}',
  expect: { toHaveScreenshot: { stylePath: './tests/e2e/pictures.css' } },
  forbidOnly: process.env['CI'] !== undefined,
  retries: 0,
  // More at once would slow the game down, and the robot walks in real time.
  fullyParallel: true,
  workers: 3,
  // Walking through every house takes a while, and longer on a slow machine.
  timeout: 90_000,
  reporter: 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'off',
    timezoneId: 'UTC',
    contextOptions: { reducedMotion: 'reduce' },
    // Only offline.spec.ts keeps the game on the device. The others need not download it twice.
    serviceWorkers: 'block',
  },
  webServer: {
    command: `npx vite preview --port ${PORT} --strictPort`,
    port: PORT,
    reuseExistingServer: process.env['CI'] === undefined,
  },
  projects: [
    {
      name: 'desktop',
      testIgnore: '**/phone.spec.ts',
      use: { viewport: DESKTOP },
    },
    { name: 'phone', testMatch: '**/phone.spec.ts', use: { ...devices['Pixel 7'] } },
    ...OTHER_BROWSERS,
  ],
});
