import { describe, expect, it } from 'vitest';

import { parseScripts } from '../../../tools/content/scripts';

const only = (step: string) => parseScripts('t.yaml', `s: [${step}]`)['s'];

describe('parseScripts', () => {
  it.each([
    ['Hello.', { op: 'say', speaker: null, text: 'Hello.' }],
    ['Pip: "Hi: there"', { op: 'say', speaker: 'Pip', text: 'Hi: there' }],
    ['{ set: a }', { op: 'set', flag: 'a', isSet: true }],
    ['{ clear: a }', { op: 'set', flag: 'a', isSet: false }],
    ['{ give: egg }', { op: 'give', itemId: 'egg', count: 1, once: null }],
    ['{ give: egg, count: 2, once: nest }', { op: 'give', itemId: 'egg', count: 2, once: 'nest' }],
    ['{ sound: bell }', { op: 'sound', soundId: 'bell' }],
    ['{ wait: 100 }', { op: 'wait', ms: 100 }],
    ['{ face: [pip, up] }', { op: 'face', actorId: 'pip', direction: 'up' }],
    ['{ warp: [inn, 1, 2, up] }', { op: 'warp', to: { mapId: 'inn', x: 1, y: 2, facing: 'up' } }],
    ['{ forge: open }', { op: 'forge' }],
    ['{ reforge: [stick, sword] }', { op: 'reforge', from: 'stick', to: 'sword' }],
    ['{ chapter: 2 }', { op: 'chapter', chapter: 2 }],
    ['{ music: calm }', { op: 'music', songId: 'calm' }],
    ['{ music: none }', { op: 'music', songId: null }],
    ['{ look: up 2 }', { op: 'look', way: ['up', 'up'] }],
    ['{ look: up 12 }', { op: 'look', way: Array.from({ length: 12 }, () => 'up') }],
    ['{ look: hero }', { op: 'look', way: [] }],
    ['{ walk: [pip, up, left 2] }', { op: 'walk', actorId: 'pip', way: ['up', 'left', 'left'] }],
    ['{ shake: 300 }', { op: 'shake', ms: 300 }],
    ['{ flash: 100 }', { op: 'flash', ms: 100 }],
    [
      '{ battle: [Rat], background: cellar }',
      { op: 'battle', foes: ['Rat'], background: 'cellar', rounds: null },
    ],
    [
      '{ battle: [Rat], background: cellar, rounds: 3 }',
      { op: 'battle', foes: ['Rat'], background: 'cellar', rounds: 3 },
    ],
    ['{ credits: roll }', { op: 'credits' }],
    ['{ learn: 8 }', { op: 'learn', xp: 8 }],
    ['{ spell: NO, notes: [d, a], hints: [N.] }', { op: 'spell', word: 'NO', notes: ['d', 'a'], hints: ['N.'] }],
  ])('reads %s', (step, line) => {
    expect(only(step)).toEqual([line]);
  });

  it('reads a question without a speaker', () => {
    const [ask] = only('{ ask: "Sure?", options: [{ label: a, then: [A] }, { label: b, then: [B] }] }') ?? [];
    expect(ask).toMatchObject({ op: 'ask', speaker: null, text: 'Sure?' });
  });

  it('reads a fight that costs nothing, and who comes next in it', () => {
    const row = '{ battle: [Rat], more: [[Moth, Moth], [Rat]], share: { health: 0.5, blows: 1 }, background: cellar, then: [Good.], else: [Oh.] }';
    expect(only(row)).toMatchObject([
      { op: 'battle', foes: ['Rat'], more: [['Moth', 'Moth'], ['Rat']], share: { health: 0.5, blows: 1 }, rounds: null, trial: { otherwise: 3 } },
      { text: 'Good.' },
      { op: 'jump', target: 4 },
      { text: 'Oh.' },
    ]);
  });

  it.each([
    ['only one way on', '{ battle: [Rat], background: cellar, then: [Good.] }'],
    ['more foes in a real fight', '{ battle: [Rat], background: cellar, more: [[Rat]] }'],
    ['weaker foes in a real fight', '{ battle: [Rat], background: cellar, share: { health: 0.5, blows: 1 } }'],
  ])('refuses a fight with %s', (_what, step) => {
    expect(() => only(step)).toThrow('Invalid input');
  });

  it('reads what is taken, with or without another way', () => {
    expect(only('{ take: egg, count: 3, then: [Thanks.] }')).toEqual([
      { op: 'take', itemId: 'egg', count: 3, target: 2 },
      { op: 'say', speaker: null, text: 'Thanks.' },
    ]);
    expect(only('{ take: egg, then: [Thanks.], else: [Oh.] }')).toMatchObject([
      { op: 'take', count: 1, target: 3 },
      { text: 'Thanks.' },
      { op: 'jump', target: 4 },
      { text: 'Oh.' },
    ]);
  });

  it('reads one condition or several', () => {
    expect(only('{ if: "!a", then: [x], else: [y] }')?.[0]).toEqual({
      op: 'unless',
      when: [{ flag: 'a', isSet: false }],
      target: 3,
    });
    expect(only('{ if: [a, "!b"], then: [x] }')?.[0]).toMatchObject({
      when: [
        { flag: 'a', isSet: true },
        { flag: 'b', isSet: false },
      ],
    });
  });

  it.each([
    ['an unknown keyword', '{ give: egg, cuont: 2 }'],
    ['a question with one answer', '{ ask: "?", options: [{ label: a, then: [A] }] }'],
    ['a word without a note for every letter', '{ spell: NO, notes: [d], hints: [N.] }'],
    ['a word in small letters', '{ spell: no, notes: [d, a], hints: [N.] }'],
    ['an empty branch', '{ if: a, then: [] }'],
    ['a flag in capitals', '{ if: A, then: [x] }'],
    ['a walk to nowhere', '{ walk: [pip, away] }'],
    ['a look at nothing', '{ look: away }'],
    ['a walk with no steps', '{ walk: [pip, up 0] }'],
    ['a look over the edge of every map', '{ look: up 20 }'],
    ['two speakers at once', '{ Pip: Hi, Maud: Hello }'],
  ])('refuses %s and names the file', (_what, step) => {
    expect(() => only(step)).toThrow(/^t\.yaml: s > 0/);
  });

  it('names the file when nothing in it makes sense', () => {
    expect(() => parseScripts('t.yaml', '3')).toThrow('t.yaml: file:');
  });
});
