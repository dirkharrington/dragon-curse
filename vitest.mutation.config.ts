import { defineConfig } from 'vitest/config';

/**
 * The tests that mutation testing runs: the ones for the rules, and nothing slow.
 * Used by `npm run test:mutation` only.
 */
export default defineConfig({
  test: { environment: 'node', include: ['tests/unit/core/**/*.test.ts'] },
});
