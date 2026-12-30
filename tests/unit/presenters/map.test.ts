import { describe, expect, it } from 'vitest';

import type { GameState } from '../../../src/core/state/state';
import type { Region } from '../../../src/core/world/chart';
import { planChart, type DotSheet } from '../../../src/game/presenters/chart';
import { bearing, MapPage } from '../../../src/game/presenters/pages/map';
import { PageNarrator } from '../../../src/game/presenters/pages/page';
import { Session } from '../../../src/game/presenters/session';
import { parseMap } from '../../../tools/content/maps';
import { parseScripts } from '../../../tools/content/scripts';
import { facts, press, rows, sounds } from '../../helpers/pages';
import { makeContent, makeState, map } from '../../helpers/world';

const room = (id: string, name: string, more = ''): string =>
  `id: ${id}\nname: ${name}\nmusic: calm\nground: |2\n  ,,,\n  ,,,\n  ,,,\n${more}`;

const TOWN = `
id: town
name: Town
music: calm
ground: |2
  ,,,,,,,,
  ,,,,,,,,
  ,,,,,,,,
people:
  - { id: smith, sprite: brannoc, at: [2, 0], script: smith }
  - { id: host, sprite: brannoc, at: [7, 0], script: host }
spots:
  - { id: stone, at: [4, 1], on: search, script: stone }
exits:
  - { at: [0, 2], to: [hut, 1, 1, up] }
  - { at: [7, 2], to: [moor, 1, 1, up] }
`;

const region = (name: string, places: readonly string[], more: Partial<Region> = {}): Region => ({
  name,
  about: `This is ${name}.`,
  places,
  inside: [],
  secret: [],
  ...more,
});

const quest = (id: string, where: string) => ({
  id,
  name: `The ${id}`,
  from: 'Pip',
  notes: [{ when: [{ flag: id, isSet: true }], text: 'Go.', region: where }],
  done: [{ flag: `${id}-done`, isSet: true }],
});

const content = makeContent({
  regions: [region('Vale', ['town', 'fog'], { inside: ['hut'] }), region('Heath', ['moor']), region('Sea', ['isle'])],
  unmapped: { fog: 'Nobody can see a thing.' },
  quests: [quest('goose', 'Vale'), quest('kettle', 'Sea'), quest('spoon', 'Sea')],
  travel: [],
  scripts: parseScripts(
    't',
    `
smith: [{ shop: stall }, { forge: open }]
host: [{ rest: everyone }, { shrine: here }]
stone: [{ shrine: here }]
opening: [Hello.]
`,
  ),
  maps: {
    town: map(TOWN),
    hut: map(
      room(
        'hut',
        'Hut',
        'people:\n  - { id: smith, sprite: brannoc, at: [0, 0], script: smith }\nexits:\n  - { at: [2, 2], to: [town, 1, 2, down] }\n',
      ),
    ),
    moor: map(room('moor', 'Moor')),
    fog: map(room('fog', 'Fog')),
    isle: map(room('isle', 'Isle')),
  },
  start: { mapId: 'town', x: 4, y: 2, facing: 'down' },
});

const TOWN_SEEN = '8x3:_D';
const SEEN = '3x3:P';
const visit = (seen: GameState['seen'] = { town: TOWN_SEEN }, changes: Partial<GameState> = {}) =>
  new MapPage(new Session(content, makeState(content, { seen, ...changes })));
const at = (mapId: string) => ({ position: { mapId, x: 1, y: 1, facing: 'up' } }) as const;

describe('the map of this place', () => {
  it('lists what is marked, and says where it is', () => {
    const page = visit();
    expect(page.view).toMatchObject({ title: 'Map', tabs: ['Here', 'Everywhere'], tab: 0, corner: 'Vale' });
    expect(page.view.list?.items.map(({ label, value, detail }) => [label, value, detail])).toEqual([
      ['Shrine', undefined, 'Right beside you.'],
      ['Inn', undefined, 'North-east of you.'],
      ['Stall', 'Anvil', 'An anvil and a shop. North-west of you.'],
      ['Not on the map yet', 'Door', 'West of you.'],
      ['Not on the map yet', 'Way', 'East of you.'],
    ]);
  });

  it('shows the same things on a picture, with the one that the cursor is on', () => {
    const page = visit();
    expect(page.view.side).toEqual({
      kind: 'map',
      title: 'Town',
      mapId: 'town',
      marks: [
        { x: 4, y: 1, picture: 'shrine' },
        { x: 7, y: 0, picture: 'inn' },
        { x: 2, y: 0, picture: 'anvil' },
        { x: 0, y: 2, picture: 'way' },
        { x: 7, y: 2, picture: 'way' },
      ],
      you: { x: 4, y: 2 },
      selected: 0,
    });
    press(page, 'down', 'down');
    expect(page.view.side).toMatchObject({ selected: 2 });
    expect(sounds(press(page, 'confirm'))).toEqual(['bump']);
    expect(press(page, 'cancel')).toContainEqual({ type: 'closed' });
  });

  it('names what lies behind a door once somebody has been there', () => {
    const page = visit({ town: TOWN_SEEN, hut: SEEN, moor: SEEN });
    expect(rows(page.view).slice(3)).toEqual([
      ['Hut', 'Anvil'],
      ['Moor', 'Way'],
    ]);
  });

  it('is put into words, the name of the place only once', () => {
    const page = visit();
    const narrator = new PageNarrator();
    expect(narrator.tell(page.view)).toBe('Map. Vale. Here. Shrine. Right beside you. Map of Town');
    press(page, 'down', 'down', 'down');
    expect(narrator.tell(page.view)).toBe('Not on the map yet: Door. West of you.');
  });

  it('has no name of its own where the region is called the same', () => {
    const same = { ...content, regions: [region('Moor', ['moor'])] };
    const page = new MapPage(new Session(same, makeState(same, { seen: { moor: SEEN }, ...at('moor') })));
    expect(new PageNarrator().tell(page.view)).toBe(
      'Map. Moor. Here. As far as you can see, there is nothing to mark here.',
    );
  });

  it('is a single line where nobody can draw one', () => {
    const page = visit({}, at('fog'));
    expect(page.view).toMatchObject({ list: null, side: null, empty: 'Nobody can see a thing.', detail: '' });
  });

  it('is only a picture where nothing is marked', () => {
    const page = visit({ moor: SEEN }, at('moor'));
    expect(page.view).toMatchObject({
      list: null,
      side: { kind: 'map', marks: [], selected: null },
      empty: 'As far as you can see, there is nothing to mark here.',
    });
    expect(new PageNarrator().tell(page.view)).toContain('Map of Moor');
  });
});

describe('the map of everywhere', () => {
  const everywhere = (...visitor: Parameters<typeof visit>) => {
    const page = visit(...visitor);
    press(page, 'right');
    return page;
  };

  it('lists the regions, with what is still to be done in them', () => {
    const page = everywhere(undefined, { flags: { goose: true, kettle: true, spoon: true } });
    expect(page.view).toMatchObject({ tab: 1, corner: '', detail: 'This is Vale.' });
    expect(rows(page.view)).toEqual([
      ['Vale', '1 quest'],
      ['Sea', '2 quests'],
    ]);
    expect(facts(page.view)).toEqual(['Quest The goose']);
    // Somebody has told of the sea, but nobody has been there.
    press(page, 'down');
    expect(page.view.detail).toBe('The map does not know any place there yet.');
    expect(facts(page.view)).toEqual(['Quest The kettle', 'Quest The spoon']);
    expect(sounds(press(page, 'confirm'))).toEqual(['bump']);
  });

  it('leaves out what is done, and begins where the party is', () => {
    const page = everywhere({ town: TOWN_SEEN, moor: SEEN }, { ...at('moor'), flags: { goose: true, 'goose-done': true } });
    expect(rows(page.view)).toEqual([
      ['Vale', undefined],
      ['Heath', undefined],
    ]);
    expect(page.view.side).toMatchObject({ title: 'Heath', facts: [] });
  });

  it('has the region of somebody who has never been outside', () => {
    const page = everywhere({ hut: SEEN }, at('hut'));
    expect(rows(page.view)).toEqual([['Vale', undefined]]);
    expect(page.view.detail).toBe('The map does not know any place there yet.');
  });

  it('opens a region, and shows every place in it that the party knows', () => {
    const page = everywhere({ town: TOWN_SEEN, fog: SEEN, hut: SEEN });
    expect(sounds(press(page, 'confirm'))).toEqual(['confirm']);
    expect(page.view).toMatchObject({ tabs: ['Vale'], tab: 0, corner: '' });
    expect(rows(page.view)).toEqual([
      ['Town', 'Here'],
      ['Fog', undefined],
    ]);
    expect(page.view.detail).toBe('A shrine, a bed for the night, an anvil and a shop.');
    expect(page.view.side).toMatchObject({ mapId: 'town', you: { x: 4, y: 2 }, selected: null });
    expect(new PageNarrator().tell(page.view)).not.toContain('Map of');
    expect(sounds(press(page, 'confirm'))).toEqual(['bump']);
    press(page, 'down');
    expect(page.view.detail).toBe('Nobody can see a thing.');
    expect(page.view.side).toEqual({ kind: 'map', title: 'Fog', mapId: null, marks: [], you: null, selected: null });
  });

  it('says in which town a house is', () => {
    const page = everywhere({ town: TOWN_SEEN, hut: SEEN, fog: SEEN }, at('hut'));
    press(page, 'confirm');
    expect(rows(page.view)).toEqual([
      ['Town', 'Here'],
      ['Fog', undefined],
    ]);
    // Nobody stands in the street.
    expect(page.view.side).toMatchObject({ mapId: 'town', you: null });
  });

  it('goes back to the region that was open, and from there out', () => {
    const page = everywhere({ town: TOWN_SEEN, moor: SEEN });
    press(page, 'down', 'confirm');
    expect(rows(page.view)).toEqual([['Moor', undefined]]);
    expect(page.view.detail).toBe('No shrine, no bed, no anvil and no shop, as far as you know.');
    expect(press(page, 'cancel')).toEqual([{ type: 'sound', soundId: 'cancel' }]);
    expect(page.view.list?.selected.label).toBe('Heath');
    // Left and right do not leave the region, and nothing starts over.
    press(page, 'confirm', 'left', 'right');
    expect(page.view.list?.selected.label).toBe('Moor');
    press(page, 'cancel');
    expect(page.view).toMatchObject({ tabs: ['Here', 'Everywhere'], tab: 1 });
    press(page, 'left');
    expect(page.view).toMatchObject({ tab: 0, side: { kind: 'map' }, list: { index: 0 } });
    expect(press(page, 'cancel')).toContainEqual({ type: 'closed' });
  });

  it('has places of which only the shrine is known, in games from before there was a map', () => {
    const page = everywhere({ town: TOWN_SEEN, moor: '3x3:A' });
    press(page, 'down', 'confirm');
    expect(page.view.detail).toBe('You know its shrine. The map fills in when you go there.');
  });

  it('works in a place that belongs nowhere', () => {
    const lost = { ...content, regions: [region('Heath', ['moor'])] };
    const page = new MapPage(new Session(lost, makeState(lost, { seen: { town: TOWN_SEEN } })));
    expect(page.view.corner).toBe('');
    press(page, 'right');
    expect(page.view).toMatchObject({ list: null, side: null });
  });
});

describe('directions', () => {
  it.each([
    [0, 0, 'Right beside you.'],
    [1, -1, 'Right beside you.'],
    [0, -3, 'North of you.'],
    [1, 4, 'South of you.'],
    [9, 2, 'East of you.'],
    [-9, 0, 'West of you.'],
    [5, -4, 'North-east of you.'],
    [-5, 4, 'South-west of you.'],
  ])('%i across and %i down', (x, y, words) => {
    expect(bearing({ x: 10, y: 10 }, { x: 10 + x, y: 10 + y })).toBe(words);
  });
});

const FLAT = { width: 1, height: 1, solid: ['.'], counter: false, flat: true } as const;

describe('a place from far away', () => {
  const FIELD = `
id: field
name: Field
music: calm
ground: |2
  ####
  ####
  ,,,,
  ,,,,
props: |2
  ....
  ....
  .T..
  r...
place:
  - { prop: stump, at: [3, 3], when: found }
`;
  const legend = { terrains: { ',': 'floor', '#': 'wall' }, props: { T: 'oak', r: 'rug' } };
  const yard = makeContent({
    maps: { field: parseMap('t', FIELD, legend) },
    props: {
      oak: { ...FLAT, id: 'oak', flat: false },
      rug: { ...FLAT, id: 'rug', width: 2, solid: ['..'] },
    },
  });
  const sheet: DotSheet = {
    ground: { floor: [1], wall: [2, 3] },
    // Taller and wider than its base, with nothing in the upper corners.
    props: { oak: [[null, 7, null], [8, 8, 8]], stump: [[9]], rug: [[5, 5]] },
  };
  const all = { field: '4x4:P' };

  it('has a dot for every square, and for the front and the top of a wall', () => {
    const rowsOf = (flags = {}, seen: GameState['seen'] = all) => planChart(yard, { flags, seen }, sheet, 'field');
    expect(rowsOf()).toEqual([
      [3, 3, 3, 3],
      [2, 7, 2, 2],
      [8, 8, 8, 1],
      [5, 5, 1, 1],
    ]);
    expect(rowsOf({ found: true })[3]).toEqual([5, 5, 1, 9]);
    expect(rowsOf({}, {})).toEqual(Array(4).fill([null, null, null, null]));
    expect(rowsOf({}, { field: '4x4:B' })[0]).toEqual([3, 3, null, null]);
  });
});
