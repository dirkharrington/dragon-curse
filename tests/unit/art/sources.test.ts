import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { sourcesOf, sumOf } from '../../../tools/art/sources';

let folder = '';
const write = (name: string, text: string): string => {
  const path = join(folder, name);
  writeFileSync(path, text);
  return path;
};

beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'dragon-curse-sources-'));
});

afterEach(() => {
  rmSync(folder, { recursive: true });
});

describe('sourcesOf', () => {
  it('follows every import of the project, also in a circle, and nothing else', () => {
    const main = write('main.ts', "import { readFileSync } from 'node:fs';\nimport {\n  a,\n  b,\n} from './part';\nexport * from './data.json';");
    const part = write('part.ts', "import type { C } from './main';\nconst from = 'nowhere';");
    const data = write('data.json', '{}');
    write('alone.ts', '');
    expect(sourcesOf(main)).toEqual([data, main, part]);
  });

  it('follows files that a module reads', () => {
    const font = write('font.ts', "const GLYPHS = parse(readFileSync(new URL('./glyphs.txt', import.meta.url), 'utf8'));");
    const glyphs = write('glyphs.txt', 'A');
    expect(sourcesOf(font)).toEqual([font, glyphs]);
  });

  it('finds the drawings and the data they are made from', () => {
    const root = join(import.meta.dirname, '../../..');
    const names = sourcesOf(join(root, 'tools/art/build.ts')).map((path) => path.slice(root.length + 1));
    expect(names).toEqual(expect.arrayContaining(['src/content/palette.ts', 'src/core/world/autotile.ts', 'tools/art/png.ts', 'tools/art/glyphs.txt']));
    expect(names).not.toContain('src/main.ts');
  });
});

describe('sumOf', () => {
  it('stays the same until a file changes, or its name', () => {
    const one = write('one.txt', 'one');
    const two = write('two.txt', 'one');
    const before = sumOf([one]);
    expect(sumOf([one])).toBe(before);
    expect(sumOf([two])).not.toBe(before);
    expect(sumOf([one, two])).not.toBe(before);
    write('one.txt', 'two');
    expect(sumOf([one])).not.toBe(before);
  });
});
