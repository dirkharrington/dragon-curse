import { defineConfig, devices } from '@playwright/test';

const PORT = 4173;

export default defineConfig({
  testDir: 'tests/e2e',
  outputDir: 'test-results',
  // Pictures are only compared on the machine type that made them.
  snapshotPathTemplate: 'tests/e2e/pictures/{arg}{ext}',
  forbidOnly: process.env['CI'] !== undefined,
  retries: 0,
  reporter: 'list',
  use: { baseURL: `http://localhost:${PORT}`, trace: 'off', contextOptions: { reducedMotion: 'reduce' } },
  webServer: {
    command: `npx vite preview --port ${PORT} --strictPort`,
    port: PORT,
    reuseExistingServer: process.env['CI'] === undefined,
  },
  projects: [
    {
      name: 'desktop',
      testIgnore: '**/phone.spec.ts',
      use: { viewport: { width: 1152, height: 648 } },
    },
    { name: 'phone', testMatch: '**/phone.spec.ts', use: { ...devices['Pixel 7'] } },
  ],
});
