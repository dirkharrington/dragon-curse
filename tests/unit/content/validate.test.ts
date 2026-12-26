import { describe, expect, it } from 'vitest';

import type { GameContent } from '../../../src/content/types';
import { parseScripts } from '../../../tools/content/scripts';
import { findProblems } from '../../../tools/content/validate';
import { FIELD, makeContent, map, SCRIPTS } from '../../helpers/world';

const ART = {
  characterSprites: new Set(['brannoc', 'pip']),
  glyphs: new Set('ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz.,!?'),
};

// The rest of the small world uses this script nowhere.
const SOUND_SCRIPTS = SCRIPTS.replace(/again:[^]*/, '').replace(
  '  - Good morning.',
  '  - if: found\n    then: [Hello again.]\n  - Good morning.',
);

const problems = (changes: Partial<GameContent>): readonly string[] =>
  findProblems(makeContent({ scripts: parseScripts('t', SOUND_SCRIPTS), ...changes }), ART);

const withField = (from: string, to: string): Partial<GameContent> => {
  expect(FIELD).toContain(from);
  return { maps: { ...makeContent().maps, field: map(FIELD.replace(from, to)) } };
};

const withScript = (steps: string): Partial<GameContent> => ({
  scripts: parseScripts('t', SOUND_SCRIPTS.replace('  - Good morning.', `  - ${steps}`)),
});

describe('findProblems', () => {
  it('has nothing to say about a sound world', () => {
    expect(problems({})).toEqual([]);
  });

  it.each([
    ['nowhere', '{ warp: [moon, 0, 0, up] }', 'leads to the map "moon", which does not exist'],
    ['into a tree', '{ warp: [field, 1, 1, up] }', 'leads into something solid at 1, 1 on field'],
    ['onto a door', '{ warp: [field, 0, 3, up] }', 'arrives on top of an exit at 0, 3 on field'],
    ['a stranger', 'Zed: Hi.', '"Zed" is not in the list of characters'],
    ['an unknown letter', 'Café.', 'uses letters the font does not have: é'],
    [
      'an unknown letter in an answer',
      '{ ask: "What?", options: [{ label: "No%", then: [A.] }, { label: B, then: [B.] }] }',
      'the font does not have: %',
    ],
    ['an unknown item', '{ give: moon }', 'gives "moon", which does not exist'],
    ['an unknown sound', '{ sound: moon }', 'plays "moon", which does not exist'],
    ['a flag nobody sets', '{ if: moon, then: [A.] }', 'asks for the flag "moon", which nothing sets'],
    ['a flag nobody needs', '{ set: moon }', 'the flag "moon" is set but nothing asks for it'],
  ])('notices a script with %s', (_what, step, message) => {
    expect(problems(withScript(step)).join('\n')).toContain(message);
  });

  it.each([
    ['unknown music', 'music: calm', 'music: loud', 'plays "loud", which does not exist'],
    ['an unknown sprite', 'sprite: pip', 'sprite: cat', 'child uses the sprite "cat"'],
    ['an unknown script', 'script: talk }', 'script: moo }', 'runs the script "moo"'],
    ['someone inside a tree', 'at: [0, 1]', 'at: [1, 1]', 'child stands inside something at 1, 1'],
    ['a prop on water', '  ......\npeople', '  ....T.\npeople', 'has a oak at 4, 3 on water'],
    ['a spot in the water', 'at: [3, 3]', 'at: [5, 3]', 'trap at 5, 3 cannot be reached'],
    ['a door in the water', 'at: [0, 3], to', 'at: [5, 3], to', 'the exit at 5, 3 cannot be reached'],
  ])('notices a map with %s', (_what, from, to, message) => {
    expect(problems(withField(from, to)).join('\n')).toContain(message);
  });

  it('notices people who are walled in', () => {
    const text = FIELD.replace('  ......\n  .T..C.', '  ...T..\n  .T..CT').replace('[0, 1], script', '[5, 0], script');
    const found = problems({ maps: { ...makeContent().maps, field: map(text) } });
    expect(found).toEqual(['map field: child at 5, 0 cannot be reached']);
  });

  it('knows that people can be spoken to across a counter', () => {
    const text = FIELD.replace('  ,,,,,,\n', '  ,,,~,~\n');
    const found = problems({ maps: { ...makeContent().maps, field: map(text) } });
    expect(found).toEqual([]);
  });

  it('notices props that do not exist or stick out', () => {
    const { oak: _oak, ...rest } = makeContent().props;
    expect(problems({ props: rest }).join('\n')).toContain('has a "oak", which does not exist');
    const wide = { ...makeContent().props['oak'], width: 9 } as GameContent['props'][string];
    expect(problems({ props: { ...rest, oak: wide } }).join('\n')).toContain('sticks out of the map');
  });

  it('notices maps and scripts that are never used', () => {
    const base = makeContent();
    const lonely = map(FIELD.replace('id: field', 'id: lonely').replace(/people:[^]*/, ''));
    expect(problems({ maps: { ...base.maps, lonely } })).toEqual([
      'map lonely: cannot be reached from anywhere',
    ]);
    expect(problems({ scripts: base.scripts })).toEqual(['script again: is never run']);
  });

  it('notices a game that starts with a script that does not exist', () => {
    expect(problems({ opening: 'moon' })[0]).toBe('start: runs the script "moon", which does not exist');
  });
});
