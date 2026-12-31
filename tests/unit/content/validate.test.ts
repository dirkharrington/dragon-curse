import { describe, expect, it } from 'vitest';

import type { GameContent } from '../../../src/content/types';
import { parseScripts } from '../../../tools/content/scripts';
import { findProblems, type ArtFacts } from '../../../tools/content/validate';
import { FIELD, makeContent, map, SCRIPTS } from '../../helpers/world';

const ART: ArtFacts = {
  characterSprites: new Set(['brannoc', 'pip']),
  enemyPictures: new Set(['Rat', 'Moth', 'Boss']),
  backgrounds: new Set(['cellar']),
  awards: new Set(['cup']),
  glyphs: new Set('ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz.,!?-'),
};

// The rest of the small world uses this script nowhere.
const SOUND_SCRIPTS = SCRIPTS.replace(/again:[^]*/, '').replace(
  '  - Good morning.',
  '  - if: found\n    then: [Hello again.]\n  - Good morning.',
);

const base = makeContent();
const pick = <T>(table: Readonly<Record<string, T>>, ...ids: string[]): Record<string, T> =>
  Object.fromEntries(ids.map((id) => [id, table[id] as T]));

/** The small world without everything that nobody uses in it. */
const SOUND: Partial<GameContent> = {
  scripts: parseScripts('t', SOUND_SCRIPTS),
  items: pick(base.items, 'minor-potion', 'hammer'),
  skills: pick(base.skills, 'attack', 'smash', 'mend', 'sparks', 'lullaby', 'breather', 'venom'),
  heroes: pick(base.heroes, 'rowan'),
  enemies: {},
  zones: {},
  shops: {},
  forge: { ...base.forge, upgrades: [], tempers: [] },
  travel: [],
};

const [here] = base.travel;
if (here === undefined) throw new Error('no place to travel to');
/** A field with a shrine where the child stood. */
const holy: Partial<GameContent> = {
  scripts: parseScripts('t', `${SOUND_SCRIPTS}shrine:\n  - shrine: here\n`),
  maps: {
    ...base.maps,
    field: map(FIELD.replace('spots:', 'spots:\n  - { id: stone, at: [2, 0], on: search, script: shrine }')),
  },
};
const plates = { count: 1, blows: 2, blocks: 0.5, hastens: 0 };
const riddles = (right: number, says = 'Yes.') => ({
  every: 2,
  list: [{ question: 'What?', answers: ['This', 'That'], right }],
  right: { says, gives: ['stun'] },
  wrong: { says: 'No.', gives: ['roused'] },
}) as const;

const said = { nears: 'Now%', goes: 'Gone.' };
const thief = { every: 3, lasts: 1, words: { attack: said, skills: said, items: said, guard: said }, returns: 'Back.' };

/** A lesson with these orders and this in the bag. */
const lesson = (due: readonly ('attack' | 'items' | 'flee')[], bag: Record<string, number> = {}, how = 'So.') => ({
  begins: 'Hello.',
  level: 1,
  bag,
  rounds: due.map((order) => ({ due: order, says: 'Now.', how, skillId: 'attack' })),
});

const quest = (flag: string, text: string): GameContent['quests'][number] => ({
  id: 'tea',
  name: 'Tea',
  from: 'Pip',
  notes: [{ when: [{ flag, isSet: true }], text, region: 'Here' }],
  done: [{ flag, isSet: true }],
});

const region = (places: readonly string[], secret: readonly string[] = []): GameContent['regions'][number] => ({
  name: 'Here',
  about: 'A field.',
  places,
  inside: [],
  secret,
});

const secret = (found: string): GameContent['secrets'][number] => ({
  id: 'nook',
  name: 'Nook',
  place: 'Field',
  about: 'Here.',
  found,
  clues: [{ when: [], text: 'Look.' }],
});

const award = (proof: GameContent['awards'][number]['proof'], id = 'cup', hint = 'Look.'): Partial<GameContent> => ({
  awards: [{ id, name: 'Cup', kind: 'skill', task: 'Go.', about: 'Oh.', hint, proof }],
});

const [keen] = base.forge.tempers;
if (keen === undefined) throw new Error('no temper');

const problems = (changes: Partial<GameContent>): readonly string[] =>
  findProblems(makeContent({ ...SOUND, ...changes }), ART);

const withField = (from: string, to: string): Partial<GameContent> => {
  expect(FIELD).toContain(from);
  return { maps: { ...makeContent().maps, field: map(FIELD.replace(from, to)) } };
};

const withScript = (steps: string): Partial<GameContent> => ({
  scripts: parseScripts('t', SOUND_SCRIPTS.replace('  - Good morning.', `  - ${steps}`)),
});

/** A world with a battle, a shop and creatures in the grass. */
const wild = (changes: Partial<GameContent> = {}): Partial<GameContent> => ({
  ...withScript('{ battle: [Boss], background: cellar }\n  - { shop: stall }'),
  maps: { ...base.maps, field: map(FIELD.replace('music: calm', 'music: calm\nzones: { grass: wilds }')) },
  items: pick(base.items, 'minor-potion', 'hammer', 'sword'),
  skills: { ...pick(base.skills, 'rear-up', 'big-bite'), ...SOUND.skills },
  enemies: pick(base.enemies, 'Rat', 'Boss'),
  zones: base.zones,
  shops: { stall: { id: 'stall', name: 'Stall', stock: ['minor-potion', 'sword'] } },
  ...changes,
});

const rat = base.enemies['Rat'] as GameContent['enemies'][string];
const night = {
  background: 'moon',
  moves: [{ skillId: 'howl', weight: 1 }],
  steel: 1,
  magic: 1,
  nears: 'It is getting dark.',
  begins: 'It is dark.',
};
const rowan = base.heroes['rowan'] as GameContent['heroes'][string];
const wilds = base.zones['wilds'] as GameContent['zones'][string];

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
    ['a chapter without a name', '{ chapter: 7 }', 'begins chapter 7, which has no name'],
    ['unknown music', '{ music: moon }', 'plays "moon", which does not exist'],
    ['a stranger who turns', '{ face: [zed, up] }', 'turns "zed", who is on no map'],
    ['someone who walks into a tree', '{ walk: [child, right] }', 'sends "child" where nobody can walk'],
    ['a stranger who walks', '{ walk: [zed, up] }', 'sends "zed" where nobody can walk'],
    ['a wish for nothing real', '{ take: moon, then: [A.] }', 'names the item "moon", which does not exist'],
    ['a potion from the forge', '{ reforge: [hammer, minor-potion] }', 'cannot wear "minor-potion"'],
    ['a flag nobody sets', '{ if: moon, then: [A.] }', 'asks for the flag "moon", which nothing sets'],
    ['a flag nobody needs', '{ set: moon }', 'the flag "moon" is set but nothing asks for it'],
  ])('notices a script with %s', (_what, step, message) => {
    expect(problems(withScript(step)).join('\n')).toContain(message);
  });

  it.each([
    ['unknown music', 'music: calm', 'music: loud', 'plays "loud", which does not exist'],
    [
      'unknown music later on',
      'music: calm',
      'music: calm\nlater: [{ music: loud, when: found }]',
      'plays "loud", which does not exist',
    ],
    [
      'music for a moment that never comes',
      'music: calm',
      'music: calm\nlater: [{ music: calm, when: never }]',
      'asks for the flag "never", which nothing sets',
    ],
    ['an unknown sprite', 'sprite: pip', 'sprite: cat', 'child uses the sprite "cat"'],
    ['an unknown script', 'script: talk }', 'script: moo }', 'runs the script "moo"'],
    ['someone inside a tree', 'at: [0, 1]', 'at: [1, 1]', 'child stands inside something at 1, 1'],
    ['a prop on water', '  ......\npeople', '  ....T.\npeople', 'has a oak at 4, 3 on water'],
    ['a spot in the water', 'at: [3, 3]', 'at: [5, 3]', 'trap at 5, 3 cannot be reached'],
    ['a door in the water', 'at: [0, 3], to', 'at: [5, 3], to', 'the exit at 5, 3 cannot be reached'],
  ])('notices a map with %s', (_what, from, to, message) => {
    expect(problems(withField(from, to)).join('\n')).toContain(message);
  });

  it('lets people stand where something was before they came', () => {
    const withTree = (when: string): readonly string[] =>
      problems(
        withField(
          'exits:',
          `  - { id: late, sprite: pip, at: [3, 1], script: talk, when: ${when} }\n` +
            `place:\n  - { prop: oak, at: [3, 1], when: '!found' }\nexits:`,
        ),
      );
    expect(withTree('found')).toEqual([]);
    expect(withTree("'!found'")).toEqual(['map field: late stands inside something at 3, 1']);
  });

  it('hangs banners on walls and nowhere else', () => {
    const { terrains, props, maps } = makeContent();
    const world = (x: number): Partial<GameContent> => {
      const field = map(`${FIELD}place: [{ prop: banner, at: [${x}, 0] }]\n`);
      const terrain = field.terrain.map((id, index) => (index === 5 ? 'wall' : id));
      return {
        terrains: { ...terrains, wall: { id: 'wall', kind: 'wall', walkable: false } },
        props: { ...props, banner: { ...(props['oak'] as GameContent['props'][string]), id: 'banner' } },
        maps: { ...maps, field: { ...field, terrain } },
      };
    };
    expect(problems(world(5))).toEqual([]);
    expect(problems(world(2))).toEqual(['map field: has a banner at 2, 0 on grass']);
  });

  it('lets buoys float on every kind of water and nowhere else', () => {
    const { terrains, props, maps } = makeContent();
    const world = (water: string, x: number): Partial<GameContent> => {
      const field = map(`${FIELD}place: [{ prop: buoy, at: [${x}, 3] }]\n`);
      return {
        terrains: { ...terrains, [water]: { id: water, kind: 'blob', walkable: false } },
        props: { ...props, buoy: { ...(props['oak'] as GameContent['props'][string]), id: 'buoy' } },
        maps: {
          ...maps,
          field: { ...field, terrain: field.terrain.map((id) => (id === 'water' ? water : id)) },
        },
      };
    };
    for (const water of ['water', 'brook', 'sea']) {
      expect(problems(world(water, 5))).toEqual([]);
    }
    expect(problems(world('marsh', 5))).toEqual(['map field: has a buoy at 5, 3 on marsh']);
    expect(problems(world('sea', 2))).toEqual(['map field: has a buoy at 2, 3 on grass']);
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

  it('notices ice that nobody gets away from, and creatures that live on it', () => {
    const pond = map(`
id: shed
name: Pond
music: calm
zones: { ice: wilds, grass: wilds }
ground: |2
  ~~~-~
  ,,--~
  ,~~-~
exits:
  - { at: [0, 2], to: [field, 0, 2, up] }
`);
    const { wilds } = base.zones;
    const found = problems({ maps: { ...base.maps, shed: pond }, zones: { wilds } as never, enemies: pick(base.enemies, 'Rat') });
    expect(found).toEqual([
      'map shed: nobody gets away from 3, 0 any more',
      'map shed: nobody gets away from 3, 2 any more',
      'map shed: has creatures on ice, where nobody comes to a stop',
    ]);
  });

  it('notices props that do not exist or stick out', () => {
    const { oak: _oak, ...rest } = makeContent().props;
    expect(problems({ props: rest }).join('\n')).toContain('has a "oak", which does not exist');
    const wide = { ...makeContent().props['oak'], width: 9 } as GameContent['props'][string];
    expect(problems({ props: { ...rest, oak: wide } }).join('\n')).toContain('sticks out of the map');
  });

  it('notices maps and scripts that are never used', () => {
    const lonely = map(FIELD.replace('id: field', 'id: lonely').replace(/people:[^]*/, ''));
    expect(problems({ maps: { ...base.maps, lonely }, regions: [region(['field', 'shed', 'lonely'])] })).toEqual([
      'map lonely: cannot be reached from anywhere',
    ]);
    expect(problems({ scripts: base.scripts })).toContain('script again: is never run');
  });

  it('is content with people who walk, sing and make things', () => {
    const scene = `{ walk: [child, down, up] }
  - { face: [smith, down] }
  - { music: calm }
  - { music: none }
  - { take: scrap, then: [Thanks.] }
  - { reforge: [hammer, sword] }`;
    const world = {
      ...withScript(scene),
      items: pick(base.items, 'minor-potion', 'hammer', 'sword', 'scrap'),
      forge: { ...base.forge, upgrades: [{ gold: 1, materials: { scrap: 1 } }], tempers: [{ ...keen, price: { gold: 1, materials: {} } }] },
      quests: [quest('found', 'Go.')],
      secrets: [secret('found')],
    };
    expect(problems(world)).toEqual([]);
  });

  it('is content with a world where people fight and trade', () => {
    expect(problems(wild())).toEqual([]);
  });

  it('is content with a shrine that leads to others, plates and riddles', () => {
    expect(problems({ ...holy, travel: [here] })).toEqual([]);
    const enemies = { ...pick(base.enemies, 'Boss'), Rat: { ...rat, plates, riddles: riddles(1) } };
    const art = { ...ART, enemyPictures: new Set([...ART.enemyPictures, 'Rat-0']) };
    expect(findProblems(makeContent({ ...SOUND, ...wild({ enemies }) }), art)).toEqual([]);
  });

  it('is content with a lesson', () => {
    const enemies = {
      ...pick(base.enemies, 'Boss'),
      Rat: { ...rat, lesson: lesson(['attack', 'items', 'flee'], { 'minor-potion': 1 }) },
    };
    expect(problems(wild({ enemies }))).toEqual([]);
  });

  it('is content with words to spell, credits, and somebody who only helps', () => {
    const scene = `{ ask: 'Well?', options: [{ label: Yes, when: found, then: [Good.] }, { label: No, then: [Bad.] }] }
  - { spell: NO, notes: [door, door], hints: [N.] }
  - { credits: roll }
  - battle: [Boss]
    background: cellar
    music: calm
    helper: { enemy: Helper, side: party, every: 2, nears: It breathes in. }
  - { shop: stall }`;
    const enemies = { ...pick(base.enemies, 'Rat', 'Boss'), Helper: { ...rat, id: 'Helper' } };
    expect(problems({ ...wild({ enemies }), scripts: withScript(scene).scripts as never })).toEqual([]);
  });

  it.each<[string, Partial<GameContent>, string]>([
    [
      'a question that might leave no answer',
      withScript("{ ask: 'Well?', options: [{ label: A, when: found, then: [x] }, { label: B, when: moon, then: [y] }] }"),
      'asks for the flag "moon", which nothing sets\nscript opening: asks "Well?", and might leave no answer',
    ],
    [
      'a word that makes no sound',
      withScript('{ spell: NO, notes: [door, bell], hints: ["N%"] }'),
      'script opening: uses letters the font does not have: %\nscript opening: plays "bell"',
    ],
    [
      'a battle to a song nobody has written',
      { ...wild(), ...withScript('{ battle: [Boss], background: cellar, music: bell }\n  - { shop: stall }') },
      'script opening: is fought to "bell"',
    ],
    [
      'a helper with plans of its own',
      {
        ...wild(),
        ...withScript('{ battle: [Rat], background: cellar, helper: { enemy: Boss, side: foes, every: 2, nears: "%" } }\n  - { shop: stall }'),
      },
      'enemy Boss: only helps, and cannot plan "rear-up"',
    ],
    [
      'an enemy that turns into something nobody has painted',
      wild({ enemies: { ...pick(base.enemies, 'Boss'), Rat: { ...rat, phases: { rounds: 1, list: [{ ...night, picture: 'Ghost' }] } } } }),
      'enemy Rat: turns into "Ghost", which nobody has painted',
    ],
    [
      'somebody who comes next in a fight and does not exist',
      {
        ...wild(),
        ...withScript(
          '{ battle: [Boss], more: [[Rat], [Ghost]], background: cellar, then: [Good.], else: [Oh.] }\n  - { shop: stall }',
        ),
      },
      'script opening: names the enemy "Ghost", which does not exist',
    ],
    [
      'an enemy that gets up without words',
      wild({ enemies: { ...pick(base.enemies, 'Boss'), Rat: { ...rat, rises: { share: 0.5, says: 'Up%' } } } }),
      'enemy Rat: uses letters the font does not have: %',
    ],
    [
      'an enemy that gets hot without words',
      wild({ enemies: { ...pick(base.enemies, 'Boss'), Rat: { ...rat, heats: { by: 1, most: 2, grows: 'Hot%', cools: 'Oh.' } } } }),
      'enemy Rat: uses letters the font does not have: %',
    ],
    [
      'a thief nobody can read',
      wild({ enemies: { ...pick(base.enemies, 'Boss'), Rat: { ...rat, thief } } }),
      'enemy Rat: uses letters the font does not have: %',
    ],
    ['a journey to nowhere', { travel: [{ ...here, to: { ...here.to, mapId: 'moon' } }] }, 'travel field: leads to the map "moon"'],
    ['a journey to a place without a shrine', { travel: [here] }, 'travel field: does not end in front of a shrine'],
    [
      'a journey nobody can ever make',
      { ...holy, travel: [{ ...here, when: [{ flag: 'moon', isSet: true }] }] },
      'travel field: asks for the flag "moon"',
    ],
    ['a journey nobody can read about', { ...holy, travel: [{ ...here, about: 'Go%' }] }, 'travel field: uses letters'],
    [
      'a mark nobody can read',
      { forge: { ...base.forge, upgrades: [], tempers: [], marks: { ...base.forge.marks, charm: { name: 'Go%', description: '' } } } },
      'mark charm: uses letters',
    ],
    [
      'armour that comes off without a picture',
      wild({ enemies: { ...base.enemies, Rat: { ...rat, plates } } }),
      'enemy Rat: has no picture for 0 plates',
    ],
    [
      'armour that lets nothing through',
      wild({ enemies: { ...base.enemies, Rat: { ...rat, plates: { ...plates, blocks: 1 } } } }),
      'enemy Rat: cannot be hurt behind all of its plates',
    ],
    [
      'a riddle without a right answer',
      wild({ enemies: { ...base.enemies, Rat: { ...rat, riddles: riddles(2) } } }),
      'enemy Rat: asks "What?", which has no right answer',
    ],
    [
      'a riddle nobody can read',
      wild({ enemies: { ...base.enemies, Rat: { ...rat, riddles: riddles(1, 'Go%') } } }),
      'enemy Rat: uses letters',
    ],
    ...([
      ['nobody can read', lesson(['attack'], {}, 'Go%'), 'uses letters the font does not have: %'],
      ['with nothing to use', lesson(['items']), 'teaches how to use a thing, and has none in the bag'],
      ['with something unknown', lesson(['items'], { pie: 1 }), 'names the item "pie", which does not exist'],
      ['that goes on afterwards', lesson(['flee', 'attack']), 'teaches how to flee before the lesson is over'],
    ] as const).map(([what, taught, problem]): [string, Partial<GameContent>, string] => [
      `a lesson ${what}`,
      wild({ enemies: { ...pick(base.enemies, 'Boss'), Rat: { ...rat, lesson: taught } } }),
      `enemy Rat: ${problem}`,
    ]),
    ['a shop nobody runs', wild({ shops: {} }), 'names the shop "stall", which does not exist'],
    ['an enemy nobody knows', wild({ enemies: {} }), 'names the enemy "Boss", which does not exist'],
    ['a zone nobody knows', wild({ zones: {} }), 'names the zone "wilds", which does not exist'],
    [
      'a battle in front of nothing',
      wild({ zones: { wilds: { ...wilds, background: 'moon' } } }),
      'zone wilds: is fought on "moon", which nobody has painted',
    ],
    [
      'creatures on ground that is not there',
      { maps: { ...base.maps, field: map(FIELD.replace('music: calm', 'music: calm\nzones: { lava: wilds }')) } },
      'has creatures on "lava", but none of that ground',
    ],
    [
      'an enemy without a picture',
      wild({ enemies: { ...base.enemies, Rat: { ...rat, id: 'cat' } } }),
      'enemy cat: has no picture',
    ],
    [
      'a boss that never warns',
      wild({ enemies: { ...base.enemies, Rat: { ...rat, isBoss: true } } }),
      'enemy Rat: is a boss without a warning before its biggest attack',
    ],
    [
      'an enemy that drops nothing real',
      wild({ enemies: { ...base.enemies, Rat: { ...rat, drop: { itemId: 'moon', chance: 1 } } } }),
      'enemy Rat: names the item "moon", which does not exist',
    ],
    [
      'gear in the wrong place',
      { heroes: { rowan: { ...rowan, gear: { shield: 'hammer', charm: 'moon' } } } },
      'hero rowan: cannot wear "hammer" as shield',
    ],
    ['a hero nobody knows', { startingParty: ['zed'] }, 'begins with the hero "zed", who does not exist'],
    ['a stranger who joins', withScript('{ join: zed }'), 'names the hero "zed", which does not exist'],
    ['a companion who never joins', { heroes: base.heroes }, 'hero wren: is never used'],
    [
      'a way of fighting in front of nothing',
      wild({ enemies: { ...base.enemies, Rat: { ...rat, phases: { rounds: 2, list: [night] } } } }),
      'enemy Rat: is fought on "moon", which nobody has painted',
    ],
    [
      'a way of fighting with a move nobody knows',
      wild({ enemies: { ...base.enemies, Rat: { ...rat, phases: { rounds: 2, list: [night] } } } }),
      'enemy Rat: names the skill "howl", which does not exist',
    ],
    [
      'somebody in the air without a picture',
      wild({ enemies: { ...base.enemies, Rat: { ...rat, phases: { rounds: 2, list: [{ ...night, high: 3 }] } } } }),
      'enemy Rat: has no picture "Rat-high" for when it is in the air',
    ],
    [
      'somebody else in the air without a picture',
      wild({ enemies: { ...base.enemies, Rat: { ...rat, phases: { rounds: 2, list: [{ ...night, picture: 'Moth', high: 3 }] } } } }),
      'enemy Rat: has no picture "Moth-high" for when it is in the air',
    ],
    [
      'frost without a warning',
      wild({
        skills: { ...base.skills, attack: { ...base.skills['attack'], effects: [{ type: 'afflict', status: 'frozen', chance: 1 }] } as never },
      }),
      'enemy Rat: freezes somebody with "attack" and without a warning',
    ],
    [
      'goods without a price',
      wild({ shops: { stall: { id: 'stall', name: 'Stall', stock: ['hammer'] } } }),
      'shop stall: sells "hammer", which has no price',
    ],
    [
      'clothes that nobody has drawn',
      { items: { ...SOUND.items, hammer: { ...base.items['hammer'], look: 'ghost' } as never } },
      'item hammer: makes somebody look like "ghost", which nobody has drawn',
    ],
    [
      'a rematch with nobody',
      { rematches: [{ id: 'rat', name: 'Rat', about: 'Oh%', clues: [], enemyId: 'Rats', open: [], won: 'moon' }] },
      'rematch rat: uses letters the font does not have: %\nrematch rat: asks for the flag "moon", which nothing sets\nrematch rat: has no clue',
    ],
    [
      'a rematch with an enemy that is gone',
      { rematches: [{ id: 'rat', name: 'Rat', about: 'Oh.', clues: [{ when: [], text: 'No.' }], enemyId: 'Rats', open: [], won: 'found' }] },
      'rematch rat: is about "Rats", which does not exist',
    ],
    [
      'an ending nobody can see',
      { endings: [{ id: 'bad', name: 'Bad', about: 'Oh%', clue: 'No.', seen: 'moon', now: 'found' }] },
      'ending bad: uses letters the font does not have: %\nending bad: asks for the flag "moon"',
    ],
    ['an award for nothing that happens', award({ type: 'flags', flags: ['moon'] }), 'award cup: asks for the flag "moon", which nothing sets'],
    ['an award for a chapter that is the last', award({ type: 'chapter', chapter: 2 }), 'award cup: is for chapter 2, after which no other begins'],
    ['an award that nobody has drawn', award({ type: 'chapter', chapter: 1 }, 'mug'), 'award mug: has no picture'],
    ['an award with a hint nobody can read', award({ type: 'chapter', chapter: 1 }, 'cup', 'Oh%'), 'award cup: uses letters'],
    ['credits nobody can read', { credits: [{ title: 'By', lines: [{ label: 'Pip' }, { label: 'a', value: '%' }] }] }, 'credits: uses letters'],
    ['a quest that never begins', { quests: [quest('moon', 'Go.')] }, 'quest tea: asks for the flag "moon"'],
    ['a quest nobody can read', { quests: [quest('found', 'Go%')] }, 'quest tea: uses letters'],
    [
      'a quest that goes on nowhere',
      { quests: [{ ...quest('found', 'Go.'), notes: [{ when: [], text: 'Go.', region: 'Moon' }] }] },
      'quest tea: goes on in "Moon", which is no region',
    ],
    ['a map in no region', { regions: [region(['field'])] }, 'map shed: is in no region'],
    [
      'a map in two regions',
      { regions: [region(['field', 'shed']), { ...region([], ['shed']), name: 'There' }] },
      'region There: has the map "shed", which is in Here as well',
    ],
    [
      'a town that is not there, around a house',
      { regions: [{ ...region(['field', 'moon']), inside: ['shed'] }] },
      'region Here: has a map "moon", which does not exist',
    ],
    [
      'a house that is in no town',
      { regions: [{ ...region([]), inside: ['field', 'shed'] }] },
      'map field: is a house, but has no exit to a place in the list of its region',
    ],
    ['a region with a lost map', { regions: [region(['field', 'shed'], ['moon'])] }, 'region Here: has a map "moon", which does not exist'],
    ['a region nobody can read', { regions: [{ ...region(['field', 'shed']), name: 'Here%' }] }, 'region Here%: uses letters'],
    ['a lost place without a map', { unmapped: { moon: 'Too far%' } }, 'unmapped moon: uses letters the font does not have: %\nunmapped moon: is a map that does not exist'],
    [
      'a shrine that is somewhere else',
      { ...holy, travel: [{ ...here, region: 'There' }] },
      'travel field: is in Here, and not in There',
    ],
    ['a secret nobody can find', { secrets: [secret('moon')] }, 'secret nook: asks for the flag "moon"'],
    ['a secret without a clue', { secrets: [{ ...secret('found'), clues: [] }] }, 'secret nook: has no clue'],
    [
      'a recipe nobody can find',
      { forge: { ...base.forge, upgrades: [], tempers: [{ ...keen, price: { gold: 1, materials: {} }, recipe: 'moon' }] } },
      'temper keen: asks for the flag "moon", which nothing sets',
    ],
    [
      'a forge that needs something nobody can melt',
      { forge: { ...base.forge, upgrades: [{ gold: 1, materials: { 'minor-potion': 1, moon: 1 } }], tempers: [] } },
      'forge: cannot work with "minor-potion"\nforge: names the item "moon"',
    ],
    ['things nobody uses', { items: base.items }, 'item vest: is never used'],
  ])('notices %s', (_what, changes, message) => {
    expect(problems(changes).join('\n')).toContain(message);
  });

  it('knows that a hatch may be opened later', () => {
    // The corner behind the smith is closed by a tree, until the child has left.
    const closed = FIELD.replace('  ......\n  .T..C.', '  ...T..\n  .T..CT').replace('at: [3, 2]', 'at: [5, 0]');
    const found = problems({ maps: { ...base.maps, field: map(closed) } });
    expect(found).toEqual(['map field: stump at 5, 0 cannot be reached']);
    const field = closed
      .replace('.T..CT', '.T..C.')
      .replace('people:', "place:\n  - { prop: oak, at: [5, 1], when: '!child-left' }\npeople:");
    expect(problems({ maps: { ...base.maps, field: map(field) } })).toEqual([]);
  });

  it('notices a game that starts with a script that does not exist', () => {
    expect(problems({ opening: 'moon' })[0]).toBe('start: runs the script "moon", which does not exist');
  });
});
