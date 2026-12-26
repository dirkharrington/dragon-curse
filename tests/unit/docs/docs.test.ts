import { describe, expect, it } from 'vitest';

import { findBrokenLinks } from '../../../tools/docs/links';
import { buildReference } from '../../../tools/docs/reference';
import { makeContent } from '../../helpers/world';

describe('buildReference', () => {
  it('lists items, characters and maps', () => {
    const pages = buildReference(makeContent(), [{ name: 'A | B', sprite: 'ab', about: 'Two.' }]);
    expect(pages.get('items.md')).toContain('| Minor Potion | Red. | 2 | `minor-potion` |');
    expect(pages.get('characters.md')).toContain('| A \\| B | Two. | `ab` |');
    expect(pages.get('maps.md')).toContain('| Field | 6 x 4 | 2 | Shed | `field` |');
    expect(buildReference(makeContent()).get('characters.md')).toContain('Rowan');
  });

  it('names a map by its id when it is missing', () => {
    const { shed: _shed, ...maps } = makeContent().maps;
    expect(buildReference(makeContent({ maps })).get('maps.md')).toContain('| shed |');
  });
});

describe('findBrokenLinks', () => {
  const pages = new Map([
    ['README.md', '# Hello, world!\n[a](docs/a.md) [here](#hello-world) [web](https://example.com)'],
    ['docs/a.md', '[up](../README.md#hello-world) [image](pic.png) `[code](nowhere.md)`'],
  ]);

  it('follows pages, headings and files', () => {
    expect(findBrokenLinks(pages, (path) => path === 'docs/pic.png')).toEqual([]);
  });

  it('names links that lead nowhere', () => {
    const broken = new Map([
      ...pages,
      ['b.md', '[x](gone.md) [y](README.md#gone) [z](docs/pic.png#part)'],
    ]);
    expect(findBrokenLinks(broken, (path) => path === 'docs/pic.png')).toEqual([
      'b.md: gone.md does not exist',
      'b.md: README.md#gone has no such heading',
      'b.md: docs/pic.png#part has no such heading',
    ]);
  });
});
