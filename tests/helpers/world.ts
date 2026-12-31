import type { Enemy } from '../../src/core/battle/battle';
import type { Skill } from '../../src/core/battle/effects';
import type { ForgeBook } from '../../src/core/forge/forge';
import type { Gear, KeyItem, Material, Potion } from '../../src/core/items/bag';
import type { Song } from '../../src/core/music/song';
import type { HeroPlan } from '../../src/core/party/hero';
import { newGame, type GameState } from '../../src/core/state/state';
import type { WorldMap } from '../../src/core/world/map';
import type { GameContent } from '../../src/content/types';
import { parseMap, type Legend } from '../../tools/content/maps';
import { parseScripts } from '../../tools/content/scripts';

const LEGEND: Legend = {
  terrains: { ',': 'grass', '~': 'water', '-': 'ice' },
  props: { T: 'oak', C: 'counter', F: 'flowers-red' },
};

/** Turns a list into a table by id. */
export const byId = <T extends { readonly id: string }>(list: readonly T[]): Record<string, T> =>
  Object.fromEntries(list.map((entry) => [entry.id, entry]));

const skill = (id: string, changes: Partial<Skill>): Skill => ({
  id,
  name: id,
  description: '',
  cost: 0,
  target: 'one-foe',
  effects: [{ type: 'strike', power: 1, element: null }],
  says: '{name} acts!',
  ...changes,
});

const SKILLS: readonly Skill[] = [
  skill('attack', {}),
  skill('smash', { cost: 3, effects: [{ type: 'strike', power: 2, element: null }] }),
  skill('mend', {
    cost: 2,
    target: 'one-ally',
    effects: [{ type: 'heal', amount: 10, perWisdom: 0.5 }],
  }),
  skill('sparks', {
    cost: 4,
    target: 'all-foes',
    effects: [{ type: 'blast', amount: 10, perWisdom: 1, element: 'fire' }],
  }),
  skill('lullaby', { cost: 1, effects: [{ type: 'afflict', status: 'sleep', chance: 1 }] }),
  skill('venom', {
    effects: [
      { type: 'strike', power: 1, element: null },
      { type: 'afflict', status: 'poison', chance: 1 },
    ],
  }),
  skill('breather', { target: 'self', effects: [{ type: 'heal', amount: 5, perWisdom: 0 }] }),
  skill('rear-up', { target: 'self', effects: [{ type: 'windUp', next: 'big-bite' }] }),
  skill('lull-and-rear', {
    target: 'all-foes',
    effects: [
      { type: 'afflict', status: 'sleep', chance: 1 },
      { type: 'windUp', next: 'big-bite' },
    ],
  }),
  skill('big-bite', { effects: [{ type: 'strike', power: 3, element: null }] }),
  skill('shield-up', {
    target: 'self',
    effects: [
      { type: 'cover', blows: 3 },
      { type: 'windUp', next: 'big-bite' },
    ],
  }),
  skill('breaker', { effects: [{ type: 'strike', power: 1, element: null, breaks: true }] }),
  skill('frost-breath', { effects: [{ type: 'blast', amount: 20, perWisdom: 0, element: 'frost' }] }),
  skill('choir', { cost: 1, target: 'all-allies', effects: [{ type: 'heal', amount: 5, perWisdom: 0 }] }),
];

const level1 = [1, 'smash'] as const;

const HEROES: readonly HeroPlan[] = [
  {
    id: 'rowan',
    name: 'Rowan',
    sprite: 'rowan',
    base: { hp: 40, mp: 10, strength: 16, toughness: 8, agility: 10, wisdom: 4 },
    growth: { hp: 5, mp: 1.5, strength: 2, toughness: 1.5, agility: 1, wisdom: 0.5 },
    skills: [level1, [1, 'mend'], [2, 'sparks'], [3, 'lullaby'], [3, 'breather'], [3, 'venom']].map(
      ([level, skillId]) => ({ level: level as number, skillId: skillId as string }),
    ),
    gear: { weapon: 'hammer' },
  },
  {
    id: 'wren',
    name: 'Wren',
    sprite: 'pip',
    base: { hp: 30, mp: 0, strength: 12, toughness: 6, agility: 20, wisdom: 2 },
    growth: { hp: 4, mp: 0, strength: 2, toughness: 1, agility: 2, wisdom: 0 },
    skills: [],
    gear: {},
  },
];

const enemy = (id: string, changes: Partial<Enemy>): Enemy => ({
  id,
  name: id,
  about: '',
  hp: 20,
  attack: 14,
  defence: 8,
  agility: 5,
  wisdom: 0,
  elements: {},
  immune: [],
  xp: 5,
  gold: 3,
  drop: null,
  moves: [{ skillId: 'attack', weight: 1 }],
  isBoss: false,
  isListed: true,
  ...changes,
});

const ENEMIES: readonly Enemy[] = [
  enemy('Rat', {}),
  enemy('Moth', { elements: { fire: 1.5, frost: 0.5 }, immune: ['sleep'] }),
  enemy('Knight', {
    hp: 500,
    agility: 1,
    immune: ['stun'],
    moves: [
      { skillId: 'attack', weight: 1 },
      { skillId: 'shield-up', weight: 0, every: 2 },
    ],
  }),
  enemy('Icicle', { hp: 500, moves: [{ skillId: 'frost-breath', weight: 1 }] }),
  enemy('Boss', {
    hp: 200,
    isBoss: true,
    moves: [
      { skillId: 'attack', weight: 1 },
      { skillId: 'rear-up', weight: 0, every: 3 },
    ],
  }),
];

const potion = (id: string, changes: Partial<Potion>): Potion => ({
  id,
  kind: 'potion',
  name: id,
  description: '',
  price: 10,
  limit: 9,
  target: 'one-ally',
  effects: [{ type: 'heal', amount: 40, perWisdom: 0 }],
  ...changes,
});

const gear = (id: string, slot: Gear['slot'], bonus: Gear['bonus'], changes: Partial<Gear> = {}): Gear => ({
  id,
  kind: 'gear',
  name: id,
  description: '',
  price: 50,
  slot,
  bonus,
  wearers: null,
  ...changes,
});

const RELIC: KeyItem = { id: 'relic', kind: 'key', name: 'Relic', description: '', price: null, limit: 1 };

const material = (id: string, limit = 99): Material => ({
  id,
  kind: 'material',
  name: id,
  description: '',
  price: 10,
  limit,
});

const FORGE: ForgeBook = {
  upgrades: [
    { gold: 10, materials: { scrap: 2 } },
    { gold: 20, materials: { scrap: 3 } },
    { gold: 30, materials: { scrap: 1, fang: 1 } },
    { gold: 40, materials: {} },
    { gold: 50, materials: {} },
  ],
  tempers: [
    {
      id: 'keen',
      name: 'Keen',
      description: 'Sharp.',
      slots: ['weapon'],
      price: { gold: 5, materials: { fang: 1 } },
      recipe: null,
    },
    {
      id: 'ember',
      name: 'Ember',
      description: 'Hot.',
      slots: ['weapon'],
      price: { gold: 5, materials: {} },
      recipe: null,
    },
    {
      id: 'steadfast',
      name: 'Steadfast',
      description: 'Solid.',
      slots: ['armour', 'shield'],
      price: { gold: 5, materials: {} },
      recipe: 'recipe',
    },
  ],
  marks: {
    weapon: { name: 'First Blow', description: 'Begins well.' },
    armour: { name: 'Last Breath', description: 'Holds once.' },
    shield: { name: 'Clear Head', description: 'Keeps trouble out.' },
    charm: { name: 'Deep Spring', description: 'Gives back.' },
  },
};

const ITEMS = [
  potion('minor-potion', { name: 'Minor Potion', description: 'Red.', limit: 2 }),
  potion('feast', { target: 'all-allies' }),
  potion('tonic', { effects: [{ type: 'restore', amount: 5 }] }),
  potion('antidote', { effects: [{ type: 'cure', statuses: ['poison', 'sleep'] }] }),
  potion('emberwake', { effects: [{ type: 'revive', share: 0.5 }] }),
  potion('bitterroot', { effects: [{ type: 'repel', steps: 3 }] }),
  RELIC,
  material('scrap'),
  material('fang'),
  gear('hammer', 'weapon', { attack: 4 }, { price: null }),
  gear('sword', 'weapon', { attack: 10 }),
  gear('bow', 'weapon', { attack: 12 }, { wearers: ['wren'], reaches: true }),
  gear('vest', 'armour', { defence: 6, maxHp: 10 }),
];

const SILENCE: Song = { loop: false, seconds: 1, voices: [] };

/** A field with a tree, a counter with someone behind it, and a shed next door. */
export const FIELD = `
id: field
name: Field
music: calm
ground: |2
  ,,,,,,
  ,,,,,,
  ,,,,,,
  ,,,,~~
props: |2
  ......
  .T..C.
  ..F...
  ......
people:
  - { id: smith, sprite: brannoc, at: [4, 0], facing: up, script: talk }
  - { id: child, sprite: pip, at: [0, 1], script: talk, when: '!child-left' }
exits:
  - { at: [0, 3], to: [shed, 1, 1, up] }
spots:
  - { id: stump, at: [3, 2], on: search, script: look }
  - { id: trap, at: [3, 3], on: touch, script: leave }
  - { id: under-tree, at: [1, 1], on: search, script: look, when: child-left }
`;

const SHED = `
id: shed
name: Shed
music: calm
ground: |2
  ,,,
  ,,,
  ,,,
exits:
  - { at: [1, 2], to: [field, 0, 2, up] }
`;

export const SCRIPTS = `
opening:
  - Good morning.
  - Brannoc: "Up, {hero}!"
talk:
  - ask: Well?
    by: Brannoc
    options:
      - { label: Yes, then: [Good.] }
      - { label: No, then: [Bad.] }
look:
  - { give: minor-potion, once: found }
  - It is empty now.
leave:
  - if: '!child-left'
    then:
      - set: child-left
      - sound: door
      - wait: 500
    else:
      - clear: child-left
      - face: [smith, down]
      - warp: [shed, 1, 1, down]
again:
  - if: found
    then: [Found it.]
trade:
  - shop: stall
  - Come again.
duel:
  - battle: [Rat]
    background: cellar
  - You won.
bed:
  - pay: 5
    then:
      - rest: everyone
      - shrine: here
    else: [Too poor.]
purse:
  - gold: 30
anvil:
  - forge: open
  - Come back soon.
journey:
  - travel: open
  - You stay.
riddle-me:
  - { spell: REX, notes: [door, door, door], hints: [Three letters.] }
  - It looks up.
the-end:
  - credits: roll
  - Once more.
mending:
  - take: relic
    then:
      - reforge: [hammer, sword]
      - Done.
    else: [Where is it?]
scene:
  - battle: [Boss]
    background: cellar
    rounds: 3
  - It is over.
drama:
  - music: none
  - walk: [smith, left 2, up]
  - look: down 2
  - shake: 300
  - flash: 200
  - music: calm
  - chapter: 2
welcome:
  - join: wren
  - And so there were two.
reset:
  - warp: [field, 2, 2, up]
last-stand:
  - music: none
  - walk: [smith, left]
  - battle: [Rat]
    background: cellar
`;

/** Reads a map with the small set of letters used in the tests. */
export function map(text: string): WorldMap {
  return parseMap('test.yaml', text, LEGEND);
}

/** A small world with one of everything the rules know. */
export function makeContent(changes: Partial<GameContent> = {}): GameContent {
  return {
    start: { mapId: 'field', x: 2, y: 1, facing: 'down' },
    opening: 'opening',
    terrains: {
      grass: { id: 'grass', kind: 'plain', walkable: true },
      water: { id: 'water', kind: 'blob', walkable: false, sailable: true },
      ice: { id: 'ice', kind: 'plain', walkable: true, slippery: true },
    },
    props: {
      oak: { id: 'oak', width: 1, height: 1, solid: ['#'], counter: false, flat: false },
      counter: { id: 'counter', width: 1, height: 1, solid: ['#'], counter: true, flat: false },
      'flowers-red': { id: 'flowers-red', width: 1, height: 1, solid: ['.'], counter: false, flat: true },
    },
    items: byId(ITEMS),
    heroes: byId(HEROES),
    startingParty: ['rowan'],
    skills: byId(SKILLS),
    enemies: byId(ENEMIES),
    zones: {
      wilds: {
        id: 'wilds',
        steps: [2, 2],
        background: 'cellar',
        groups: [{ foes: ['Rat', 'Rat'], weight: 1 }],
      },
    },
    forge: FORGE,
    quests: [],
    secrets: [],
    chapters: { 2: 'Further On' },
    endings: [],
    rematches: [],
    awards: [],
    credits: [],
    shops: { stall: { id: 'stall', name: 'Stall', stock: ['minor-potion', 'sword', 'hammer'] } },
    travel: [
      {
        id: 'field',
        name: 'Field',
        region: 'Here',
        about: 'Grass.',
        to: { mapId: 'field', x: 2, y: 1, facing: 'up' },
        when: [],
      },
      {
        id: 'shed',
        name: 'Shed',
        region: 'There',
        about: 'Boards.',
        to: { mapId: 'shed', x: 1, y: 1, facing: 'up' },
        when: [{ flag: 'found', isSet: true }],
      },
    ],
    regions: [{ name: 'Here', about: 'A field.', places: ['field'], inside: ['shed'], secret: [] }],
    unmapped: {},
    maps: { field: map(FIELD), shed: map(SHED) },
    scripts: parseScripts('test.yaml', SCRIPTS),
    songs: { calm: SILENCE },
    sounds: { door: SILENCE },
    ...changes,
  };
}

/** A fresh game in the small world, with some of it changed. */
export function makeState(content: GameContent, changes: Partial<GameState> = {}): GameState {
  return { ...newGame(content, 1), ...changes };
}
