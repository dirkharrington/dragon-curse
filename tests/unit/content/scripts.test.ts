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
  ])('reads %s', (step, line) => {
    expect(only(step)).toEqual([line]);
  });

  it('reads a question without a speaker', () => {
    const [ask] = only('{ ask: "Sure?", options: [{ label: a, then: [A] }, { label: b, then: [B] }] }') ?? [];
    expect(ask).toMatchObject({ op: 'ask', speaker: null, text: 'Sure?' });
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
    ['an empty branch', '{ if: a, then: [] }'],
    ['a flag in capitals', '{ if: A, then: [x] }'],
    ['two speakers at once', '{ Pip: Hi, Maud: Hello }'],
  ])('refuses %s and names the file', (_what, step) => {
    expect(() => only(step)).toThrow(/^t\.yaml: s > 0/);
  });

  it('names the file when nothing in it makes sense', () => {
    expect(() => parseScripts('t.yaml', '3')).toThrow('t.yaml: file:');
  });
});
