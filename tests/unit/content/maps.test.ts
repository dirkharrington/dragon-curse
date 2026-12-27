import { describe, expect, it } from 'vitest';

import { FIELD, map } from '../../helpers/world';

const BARE = 'id: a\nname: A\nmusic: m\nground: |2\n  ,,\n  ,~\n';

describe('parseMap', () => {
  it('reads the ground, the props and the people', () => {
    const field = map(FIELD);
    expect([field.width, field.height]).toEqual([6, 4]);
    expect(field.terrain.filter((terrain) => terrain === 'water')).toHaveLength(2);
    expect(field.props).toEqual([
      { prop: 'oak', x: 1, y: 1, when: [] },
      { prop: 'counter', x: 4, y: 1, when: [] },
      { prop: 'flowers-red', x: 2, y: 2, when: [] },
    ]);
    expect(field.actors[1]).toEqual({
      id: 'child',
      sprite: 'pip',
      x: 0,
      y: 1,
      facing: 'down',
      script: 'talk',
      when: [{ flag: 'child-left', isSet: false }],
    });
    expect(field.exits[0]?.to).toEqual({ mapId: 'shed', x: 1, y: 1, facing: 'up' });
    expect(field.spots[0]).toEqual({ id: 'stump', x: 3, y: 2, on: 'search', script: 'look', when: [] });
  });

  it('needs nothing but the ground', () => {
    expect(map(BARE)).toMatchObject({ props: [], actors: [], exits: [], spots: [] });
  });

  it('knows which music plays later in the story', () => {
    expect(map(BARE).later).toEqual([]);
    expect(map(`${BARE}later:\n  - { music: grief, when: burned }\n`).later).toEqual([
      { music: 'grief', when: [{ flag: 'burned', isSet: true }] },
    ]);
  });

  it('is crossed on foot unless it says otherwise', () => {
    expect(map(BARE).travel).toBe('foot');
    expect(map(`${BARE}travel: ship\n`).travel).toBe('ship');
    expect(map(BARE).weather).toBeNull();
    expect(map(`${BARE}weather: snow\n`).weather).toBe('snow');
  });

  it('adds props that depend on the story', () => {
    const text = `${BARE}place:\n  - { prop: oak, at: [0, 1], when: a }\n`;
    expect(map(text).props).toEqual([{ prop: 'oak', x: 0, y: 1, when: [{ flag: 'a', isSet: true }] }]);
  });

  it.each([
    ['an uneven grid', BARE.replace(',~', ','), 'every row of ground must be 2 wide'],
    ['props of another size', `${BARE}props: |2\n  ..\n`, 'every row of props must be 2 wide and 2 high'],
    ['an unknown letter', BARE.replace('~', '?'), 'ground has an unknown letter "?" at 1, 1'],
    ['a missing name', BARE.replace('name: A\n', ''), 'test.yaml: name:'],
    ['a misspelt entry', `${BARE}peple: []\n`, 'test.yaml:'],
  ])('refuses %s', (_what, text, message) => {
    expect(() => map(text)).toThrow(message);
  });
});
