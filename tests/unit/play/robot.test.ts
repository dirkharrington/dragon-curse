import { describe, expect, it } from 'vitest';

import type { Enemy } from '../../../src/core/battle/battle';
import type { Difficulty } from '../../../src/core/battle/difficulty';
import { MAX_LEVEL, newHero, newPiece, xpForLevel } from '../../../src/core/party/hero';
import { Robot } from '../../../tools/play/robot';
import { follow } from '../../../tools/play/routes';
import { map, makeContent, makeState } from '../../helpers/world';
import { parseScripts } from '../../../tools/content/scripts';

/** A meadow full of rats, with a bed and a shop. */
const MEADOW = `
id: field
name: Meadow
music: calm
ground: |2
  ,,,,,,,,
  ,,,,,,,,
  ,,,,,,,,
zones:
  grass: wilds
people:
  - { id: nurse, sprite: brannoc, at: [6, 0], script: bed }
  - { id: farmer, sprite: pip, at: [7, 2], script: bed }
  - { id: trader, sprite: pip, at: [3, 0], script: trade }
exits:
  - { at: [0, 0], to: [shed, 1, 1, up] }
spots:
  - { id: rats-nest, at: [5, 2], on: touch, script: duel, when: '!won' }
`;

/** A place without a way in. */
const ISLAND = `
id: island
name: Island
music: calm
ground: |2
  ,,
people:
  - { id: hermit, sprite: pip, at: [0, 0], script: trade }
`;

const SCRIPTS = `
opening:
  - Good morning.
bed:
  - rest: everyone
  - shrine: here
trade:
  - shop: stall
duel:
  - battle: [Boss]
    background: cellar
  - set: won
`;

const plain = makeContent();
const world = makeContent({
  items: { ...plain.items, sword: { ...plain.items['sword'], price: 5 } as never },
  maps: { ...plain.maps, field: map(MEADOW), island: map(ISLAND) },
  scripts: parseScripts('test.yaml', SCRIPTS),
});

describe('Robot', () => {
  it('fights until it has reached a level, and rests when it has to', () => {
    const robot = new Robot(world, 1);
    expect(robot.level).toBe(1);
    robot.train(4, 'field');
    expect(robot.level).toBe(4);
    expect(robot.diary.battles).toBeGreaterThan(3);
    expect(robot.diary.rests).toBeGreaterThan(0);
    expect(robot.diary.seconds).toBeGreaterThan(60);
  });

  it('has nothing left to learn at the highest level', () => {
    const robot = new Robot(world, makeState(world, { party: [{ ...newHero(world, 'rowan'), xp: xpForLevel(MAX_LEVEL) }] }), 50);
    robot.train(MAX_LEVEL + 1, 'field');
    expect(robot.diary.battles).toBe(0);
  });

  it('goes to other maps, and comes back to fight', () => {
    const robot = new Robot(world, 1);
    follow(robot, { stops: [{ visit: 'nurse' }, { train: 2, on: 'field' }] });
    expect(robot.state.position.mapId).toBe('field');
    expect(() => {
      robot.train(9, 'nowhere');
    }).toThrow('no way to "nowhere"');
  });

  it('looks for the part of a map where something attacks', () => {
    // It stands on a quiet square at first, and most of the water is far away.
    const shore = MEADOW.replace(',,,,,,,,\n  ,,,,,,,,\n  ,,,,,,,,', ',,,,,,,,\n  ,,,,,,,,\n  ,,,,,,~~').replace(
      'grass: wilds',
      'water: wilds',
    );
    const terrains = { ...world.terrains, water: { ...world.terrains['water'], walkable: true } } as never;
    const beach = { ...world, terrains, maps: { ...world.maps, field: map(shore.replace('[7, 2]', '[7, 0]').replace('[5, 2]', '[0, 2]')) } };
    const robot = new Robot(beach, 1);
    robot.train(2, 'field');
    expect(robot.level).toBe(2);
    expect(robot.state.position.y).toBe(2);
  });

  it('tries again after a defeat', () => {
    const robot = new Robot(world, 1);
    robot.train(3, 'field');
    const { defeats } = robot.diary;
    robot.visit('rats-nest');
    expect(robot.state.flags).toMatchObject({ won: true });
    expect(robot.diary.defeats).toBeGreaterThan(defeats);
  });

  it('tries again as well if it was a question that led to the battle', () => {
    const { field } = world.maps;
    const spots = field?.spots.map((spot) => ({ ...spot, on: 'search' }));
    const den = { ...world, maps: { ...world.maps, field: { ...field, spots } as never } };
    const robot = new Robot(den, 1);
    robot.train(2, 'field');
    robot.visit('rats-nest');
    expect(robot.diary.defeats).toBeGreaterThan(0);
    expect(robot.state.flags).toEqual({ won: true });
  });

  it.each([
    ['shrugs it off', {}],
    ['has to sleep first', { xp: 0, hp: 1 }],
  ])('still picks a flower when something attacks while it turns to it, and it %s', (_, wounds) => {
    const { field } = world.maps;
    const flower = { x: 2, y: 1, when: [], id: 'flower', on: 'search', script: 'trade' };
    const scripts = { ...world.scripts, ...parseScripts('flower.yaml', 'trade:\n  - set: picked') };
    const garden = { ...world, scripts, maps: { ...world.maps, field: { ...field, spots: [flower] } as never } };
    const start = makeState(garden, {
      party: [{ ...newHero(garden, 'rowan'), xp: xpForLevel(12), ...wounds }],
      position: { mapId: 'field', x: 2, y: 0, facing: 'up' },
      untilBattle: 1,
    });
    const robot = new Robot(garden, start);
    robot.visit('flower');
    expect(robot.diary.battles).toBeGreaterThan(0);
    expect(robot.state.flags).toEqual({ picked: true });
  });

  it('gets stronger when trying again does not help', () => {
    const Boss = { ...world.enemies['Boss'], hp: 150 } as Enemy;
    const hard = { ...world, enemies: { ...world.enemies, Boss } };
    const robot = new Robot(hard, 1);
    robot.train(2, 'field');
    // This one has the same start, but nobody has told it where to train.
    const stubborn = new Robot(hard, robot.state);
    const { battles, defeats } = robot.diary;
    robot.visit('rats-nest');
    stubborn.visit('rats-nest');
    expect(stubborn.diary.defeats).toBeGreaterThan(2);
    expect(robot.diary.defeats - defeats).toBeLessThan(stubborn.diary.defeats);
    // It fought something else in between.
    expect(robot.diary.battles - battles).toBeGreaterThan(robot.diary.defeats - defeats + 1);
  });

  it('gets stronger where it is, if there is no way back to where it has trained', () => {
    const burrow = `
id: burrow
name: Burrow
music: calm
ground: |2
  ,,,,,,
  ,,,,,,
zones:
  grass: wilds
people:
  - { id: mole, sprite: pip, at: [5, 0], script: bed }
spots:
  - { id: moles-nest, at: [3, 1], on: touch, script: duel, when: '!won' }
`;
    const meadow = map(MEADOW.replace('[shed, 1, 1, up]', '[burrow, 1, 1, up]'));
    const Boss = { ...world.enemies['Boss'], hp: 150 } as Enemy;
    const maps = { ...world.maps, field: meadow, burrow: map(burrow) };
    const robot = new Robot({ ...world, maps, enemies: { ...world.enemies, Boss } }, 1);
    robot.train(3, 'field');
    robot.visit('mole');
    const { level } = robot;
    robot.visit('moles-nest');
    expect(robot.state.flags).toEqual({ won: true });
    expect(robot.diary.defeats).toBeGreaterThan(0);
    expect(robot.level).toBeGreaterThan(level);
    expect(() => {
      robot.train(MAX_LEVEL, 'field');
    }).toThrow('There is no way to "field"');
  });

  it('can play against enemies who hit harder', () => {
    const secondsOn = (difficulty: Difficulty): number => {
      const robot = new Robot(world, 1, undefined, difficulty);
      robot.train(5, 'field');
      robot.visit('rats-nest');
      return robot.diary.seconds;
    };
    expect(secondsOn('hard')).not.toBe(secondsOn('easy'));
  });

  it('goes shopping after a defeat, before it tries again', () => {
    const robot = new Robot(world, 1);
    robot.train(3, 'field');
    const { gold } = robot.state;
    expect(robot.state.party[0]?.gear.weapon).toEqual(newPiece('hammer'));
    robot.visit('rats-nest');
    // It could have paid for the sword before, but nothing sent it to the trader.
    expect(gold).toBeGreaterThan(20);
    expect(robot.state.party[0]?.gear.weapon).toEqual(newPiece('sword'));
  });

  it('gives the answer that leads to the shop, when it needs one', () => {
    const busy = `
trade:
  - ask: Well?
    options:
      - { label: A story, then: [Once upon a time.] }
      - { label: Your goods, then: [{ shop: stall }] }
      - { label: Nothing, then: [Oh.] }
`;
    const market = { ...world, scripts: { ...world.scripts, ...parseScripts('trade.yaml', busy) } };
    const robot = new Robot(market, 1);
    robot.train(3, 'field');
    robot.visit('trader');
    expect(robot.state.party[0]?.gear.weapon).toEqual(newPiece('hammer'));
    robot.visit('rats-nest');
    expect(robot.state.party[0]?.gear.weapon).toEqual(newPiece('sword'));
  });

  it('goes to a forge as well, and back to sleep', () => {
    const { field } = world.maps;
    const rat = { ...world.enemies['Rat'], gold: 20, drop: { itemId: 'scrap', chance: 1 } } as never;
    const smithy = {
      ...world,
      enemies: { ...world.enemies, Rat: rat },
      maps: {
        ...world.maps,
        field: {
          ...field,
          actors: [...(field?.actors ?? []), { ...field?.actors[2], id: 'smith', x: 4, script: 'smithy' }],
        } as never,
      },
      scripts: { ...world.scripts, ...parseScripts('smithy.yaml', 'smithy:\n  - forge: open\n') },
    };
    const robot = new Robot(smithy, 1);
    robot.train(3, 'field');
    const { rests } = robot.diary;
    robot.visit('rats-nest');
    expect(robot.state.party[0]?.gear.weapon?.level).toBeGreaterThan(0);
    expect(robot.diary.rests).toBeGreaterThan(rests);
  });

  it('does not look for a shop that it cannot reach', () => {
    const { field } = world.maps;
    if (field === undefined) throw new Error('no field');
    const lonely = {
      ...world,
      maps: { ...world.maps, field: { ...field, actors: field.actors.filter(({ id }) => id !== 'trader') } },
    };
    const robot = new Robot(lonely, 1);
    robot.train(3, 'field');
    robot.visit('rats-nest');
    expect(robot.state.party[0]?.gear.weapon).toEqual(newPiece('hammer'));
  });

  it('picks the first answer, unless it is told another one', () => {
    const talk = `
talk:
  - ask: Well?
    options:
      - { label: Yes, then: [{ set: said-yes }] }
      - { label: No, then: [{ set: said-no }] }
`;
    const { field } = world.maps;
    const actors = [{ ...field?.actors[0], id: 'judge', script: 'talk' }];
    const court = {
      ...world,
      maps: { ...world.maps, field: { ...field, actors, zones: {} } as never },
      scripts: { ...world.scripts, ...parseScripts('talk.yaml', talk) },
    };
    const robot = new Robot(court, 1);
    follow(robot, { stops: [{ visit: 'judge', answer: 1 }] });
    expect(robot.state.flags).toEqual({ 'said-no': true });
    robot.visit('judge');
    expect(robot.state.flags).toEqual({ 'said-no': true, 'said-yes': true });
  });

  it('does something again and again until it has worked', () => {
    const knock = `
trade:
  - if: knocked
    then: [{ set: opened }]
    else: [{ set: knocked }]
`;
    const door = {
      ...world,
      maps: { ...world.maps, field: { ...world.maps['field'], zones: {} } as never },
      scripts: { ...world.scripts, ...parseScripts('knock.yaml', knock) },
    };
    const robot = new Robot(door, 1);
    follow(robot, { stops: [{ until: 'opened', stops: [{ visit: 'trader' }] }] });
    expect(robot.state.flags).toEqual({ knocked: true, opened: true });
  });

  it('works a lever or takes a boat when there is no other way', () => {
    const crossing = `
bed:
  - warp: [island, 1, 0, left]
trade:
  - set: arrived
`;
    const coast = {
      ...world,
      maps: {
        ...world.maps,
        field: {
          ...world.maps['field'],
          zones: {},
          spots: [{ x: 5, y: 2, when: [], id: 'boat', on: 'search', script: 'bed' }],
        } as never,
      },
      scripts: { ...world.scripts, ...parseScripts('crossing.yaml', crossing) },
    };
    const robot = new Robot(coast, 1);
    robot.visit('hermit');
    expect(robot.state.position.mapId).toBe('island');
    expect(robot.state.flags).toEqual({ arrived: true });
    // Nothing goes back from there.
    expect(() => {
      robot.visit('nurse');
    }).toThrow('no way to "nurse" from island');
  });

  it('buys what somebody else needs, unless it has that already', () => {
    const market = {
      ...world,
      items: { ...world.items, relic: { ...world.items['relic'], price: 5, limit: 3 } as never },
      shops: { stall: { id: 'stall', name: 'Stall', stock: ['relic'] } },
      maps: { ...world.maps, field: { ...world.maps['field'], zones: {} } as never },
      scripts: { ...world.scripts, ...parseScripts('purse.yaml', 'opening:\n  - gold: 90') },
    };
    const robot = new Robot(market, 1);
    robot.visit('trader');
    expect(robot.state.bag).toEqual({});
    const errand = { buy: 'relic', enough: 2, at: 'trader' };
    follow(robot, { stops: [errand] });
    expect(robot.state.bag).toEqual({ relic: 2 });
    follow(robot, { stops: [errand] });
    expect(robot.state.bag).toEqual({ relic: 2 });
  });

  it('remembers what it had to leave behind because the bag was full', () => {
    const gift = (count: number) => ({
      ...world,
      items: { ...world.items, relic: { ...world.items['relic'], limit: 3 } as never },
      maps: { ...world.maps, field: { ...world.maps['field'], zones: {} } as never },
      scripts: {
        ...world.scripts,
        ...parseScripts('gift.yaml', `trade:\n  - { give: relic, count: ${count}, once: gift }`),
      },
    });
    const lucky = new Robot(gift(3), 1);
    lucky.visit('trader');
    expect([...lucky.leftBehind]).toEqual([]);
    const loaded = new Robot(gift(4), 1);
    loaded.visit('trader');
    expect([...loaded.leftBehind]).toEqual(['trade']);
    expect(loaded.state.flags).toEqual({});
  });

  it('knows the answer to a riddle', () => {
    const riddles: Enemy['riddles'] = {
      every: 2,
      list: [{ question: 'What?', answers: ['This', 'That', 'Neither'], right: 2 }],
      right: { says: 'Yes.', gives: ['stun', 'exposed'] },
      wrong: { says: 'No.', gives: ['roused'] },
    };
    const boss = world.enemies['Boss'] as Enemy;
    const curious = { ...world, enemies: { ...world.enemies, Boss: { ...boss, riddles } } };
    const strong = [{ ...newHero(curious, 'rowan'), xp: xpForLevel(12), hp: 60 }];
    const state = { ...makeState(curious), position: { mapId: 'field', x: 4, y: 2, facing: 'right' as const }, party: strong };
    const robot = new Robot(curious, state);
    robot.visit('rats-nest');
    expect(robot.state).toMatchObject({ battle: null, flags: { won: true } });
    expect(robot.diary.defeats).toBe(0);
  });

  it('travels from the nearest shrine to another one', () => {
    const lamp = `
bed:
  - ask: Go?
    options:
      - { label: Stay, then: [{ set: stayed }] }
      - { label: Travel, then: [{ travel: open }] }
`;
    const to = { mapId: 'island', x: 1, y: 0, facing: 'left' as const };
    const roads = {
      ...world,
      maps: { ...world.maps, field: { ...world.maps['field'], zones: {} } as never },
      scripts: { ...world.scripts, ...parseScripts('lamp.yaml', lamp) },
      travel: [{ id: 'island', name: 'Island', region: 'Sea', about: 'Small.', to, when: [] }],
    };
    const robot = new Robot(roads, 1);
    follow(robot, { stops: [{ travel: 'island' }] });
    expect(robot.state).toMatchObject({ position: to, shrine: to, script: null, flags: {} });
    expect(() => {
      robot.travel('island');
    }).toThrow('no shrine');
  });

  it('is content with a shrine that is where it wants to go', () => {
    const lamp = `
bed:
  - ask: Go?
    options:
      - { label: Stay, then: [{ set: stayed }] }
      - { label: Travel, then: [{ travel: open }] }
`;
    const to = { mapId: 'field', x: 6, y: 1, facing: 'up' as const };
    const roads = {
      ...world,
      maps: { ...world.maps, field: { ...world.maps['field'], zones: {} } as never },
      scripts: { ...world.scripts, ...parseScripts('lamp.yaml', lamp) },
      travel: [{ id: 'field', name: 'Meadow', region: 'Here', about: 'Small.', to, when: [] }],
    };
    const robot = new Robot(roads, 1);
    follow(robot, { stops: [{ travel: 'field' }] });
    // Nobody can go where they are, so it closes the list and stands beside the shrine.
    expect(robot.state).toMatchObject({ position: { mapId: 'field' }, script: null, flags: {} });
  });

  it('goes to a far shop by shrine as well, once it knows how, and back to sleep', () => {
    const roads = `
bed:
  - rest: everyone
  - shrine: here
  - ask: Go?
    options:
      - { label: Stay, then: [Good night.] }
      - { label: Travel, then: [{ travel: open }] }
`;
    const { field, island } = world.maps;
    const bed = { mapId: 'field', x: 6, y: 1, facing: 'up' as const };
    const harbour = { mapId: 'island', x: 0, y: 1, facing: 'up' as const };
    const place = { region: 'Here', about: 'Small.', when: [] };
    const far = {
      ...world,
      maps: {
        ...world.maps,
        field: { ...field, actors: field?.actors.filter(({ id }) => id !== 'trader') } as never,
        island: map(ISLAND.replace('  ,,\n', '  ,,\n  ,,\n') + '  - { id: monk, sprite: pip, at: [1, 0], script: bed }\n'),
      },
      scripts: { ...world.scripts, ...parseScripts('roads.yaml', roads) },
      travel: [
        { ...place, id: 'field', name: 'Meadow', to: bed },
        { ...place, id: 'island', name: 'Island', to: harbour },
      ],
    };
    expect(island).toBeDefined();
    const robot = new Robot(far, 1);
    robot.train(3, 'field');
    follow(robot, { stops: [{ travel: 'island' }, { travel: 'field' }] });
    expect(robot.state.party[0]?.gear.weapon).toEqual(newPiece('hammer'));
    robot.visit('rats-nest');
    expect(robot.diary.defeats).toBeGreaterThan(0);
    expect(robot.state.party[0]?.gear.weapon).toEqual(newPiece('sword'));
    expect(robot.state).toMatchObject({ flags: { won: true }, position: { mapId: 'field' } });
  });

  it('keeps accounts for every chapter', () => {
    const story = `
book:
  - gold: 50
  - chapter: 2
`;
    const field = world.maps['field'];
    const page = { ...field?.spots[0], id: 'page', x: 1, y: 2, on: 'search', script: 'book', when: [] };
    const told = {
      ...world,
      maps: { ...world.maps, field: { ...field, zones: {}, spots: [...(field?.spots ?? []), page] } as never },
      scripts: { ...world.scripts, ...parseScripts('story.yaml', story) },
      chapters: { ...world.chapters, 2: 'More Rats' },
    };
    const robot = new Robot(told, 1);
    const { gold } = robot.state;
    robot.visit('page');
    robot.visit('trader');
    const [first, second] = robot.chapters;
    expect(first).toMatchObject({ earned: 50, spent: 0, gold: gold + 50, level: 1, battles: 0 });
    expect(second).toMatchObject({ earned: 0, gold: robot.state.gold, level: 1, rounds: 0 });
    expect(second?.spent).toBe(gold + 50 - robot.state.gold);
    expect(second?.spent).toBeGreaterThan(0);
  });

  it('counts its rounds, and does not take a defeat for something it has bought', () => {
    const robot = new Robot(world, 1);
    const { gold } = robot.state;
    robot.train(3, 'field');
    const { battles, defeats, rounds, plainRounds, earned, spent } = robot.diary;
    expect(rounds).toBeGreaterThan(battles);
    expect(plainRounds).toBeGreaterThan(0);
    expect(plainRounds).toBeLessThanOrEqual(rounds);
    expect(defeats).toBeGreaterThan(0);
    expect(gold + earned - spent).toBeGreaterThan(robot.state.gold);
  });

  it('gives up when it gets nowhere', () => {
    const robot = new Robot(world, 1, 50);
    expect(() => {
      robot.train(9, 'field');
    }).toThrow('stuck on field');
    const calm = { ...world, maps: { ...world.maps, field: { ...world.maps['field'], zones: {} } as never } };
    expect(() => {
      new Robot(calm, 1).train(2, 'field');
    }).toThrow('no way to "field"');
  });
});
