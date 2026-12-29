import { existsSync, globSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { expect, it } from 'vitest';

import { smallPhaser } from '../../../tools/vite/smallPhaser';

const SOURCES = join(import.meta.dirname, '../../../node_modules/phaser/src');

const { config } = smallPhaser() as unknown as {
  readonly config: () => {
    readonly define: Readonly<Record<string, string>>;
    readonly resolve: { readonly alias: readonly { readonly find: RegExp; readonly replacement: string }[] };
  };
};

it('answers every question that Phaser asks about its own parts', () => {
  const asked = globSync(join(SOURCES, '**/*.js')).flatMap((file) =>
    [...readFileSync(file, 'utf8').matchAll(/typeof [A-Z0-9]+_[A-Z0-9_]+/g)].map(([question]) => question),
  );
  const { define } = config();
  expect(asked.length).toBeGreaterThan(50);
  expect([...new Set(asked)].filter((question) => !(question in define))).toEqual([]);
  expect(define).toMatchObject({ 'typeof WEBGL_RENDERER': 'true', FEATURE_SOUND: 'false' });
});

it('takes a part of Phaser that is there, and only instead of all of it', () => {
  const [{ find, replacement } = { find: /never/, replacement: '' }] = config().resolve.alias;
  expect(existsSync(replacement)).toBe(true);
  expect(['phaser', 'phaser/package.json', 'phaser3spectorjs'].map((name) => find.test(name))).toEqual([true, false, false]);
});
