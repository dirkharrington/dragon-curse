import { globSync, readFileSync } from 'node:fs';

import ts from 'typescript';

/** Which part of the rules to break, such as 2/4 for the second of four. All of them without it. */
const [part, parts] = (process.env.PART ?? '1/1').split('/').map(Number);

/** How much there is to break in a file. Types and comments cannot be broken. */
const sizeOf = (path) =>
  ts.transpile(readFileSync(path, 'utf8'), { target: 'es2023', module: 'esnext', removeComments: true }).length;

/** The files of each part, with about as much to break in each. A file is always in exactly one of them. */
const shares = Array.from({ length: parts }, () => ({ size: 0, files: [] }));
const files = globSync('src/core/**/*.ts').map((path) => ({ path, size: sizeOf(path) }));
for (const { path, size } of files.sort((a, b) => b.size - a.size || a.path.localeCompare(b.path))) {
  const smallest = shares.reduce((a, b) => (b.size < a.size ? b : a));
  smallest.size += size;
  smallest.files.push(path);
}

/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
export default {
  testRunner: 'vitest',
  vitest: { configFile: 'vitest.mutation.config.ts' },
  plugins: ['@stryker-mutator/vitest-runner'],
  mutate: shares[part - 1].files,
  coverageAnalysis: 'perTest',
  concurrency: 4,
  reporters: ['clear-text', 'html', 'progress-append-only'],
  clearTextReporter: { logTests: false, allowColor: false },
  htmlReporter: { fileName: 'coverage/mutation.html' },
  tempDirName: '.stryker-tmp',
  ignorePatterns: ['dist', 'coverage', 'public', 'docs', 'test-results', 'tests/e2e'],
  thresholds: { high: 95, low: 90, break: 85 },
};
