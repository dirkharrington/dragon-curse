import { describe, expect, it } from 'vitest';

import { newPiece } from '../../../src/core/party/hero';
import { Robot } from '../../../tools/play/robot';
import { follow } from '../../../tools/play/routes';
import { map, makeContent } from '../../helpers/world';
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
  items: { ...plain.items, sword: { ...plain.items['sword'], price: 12 } as never },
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

  it('goes to other maps, and comes back to fight', () => {
    const robot = new Robot(world, 1);
    follow(robot, { id: 'test', name: 'Test', stops: [{ visit: 'nurse' }, { train: 2, on: 'field' }] });
    expect(robot.state.position.mapId).toBe('field');
    expect(() => {
      robot.train(9, 'nowhere');
    }).toThrow('no way to "nowhere"');
  });

  it('tries again after a defeat', () => {
    const robot = new Robot(world, 1);
    robot.train(3, 'field');
    const { defeats } = robot.diary;
    robot.visit('rats-nest');
    expect(robot.state.flags).toMatchObject({ won: true });
    expect(robot.diary.defeats).toBeGreaterThan(defeats);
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

  it('gives up when it gets nowhere', () => {
    const calm = { ...world, maps: { ...world.maps, field: { ...world.maps['field'], zones: {} } as never } };
    const robot = new Robot(calm, 1, 50);
    expect(() => {
      robot.train(2, 'field');
    }).toThrow('stuck on field');
  });
});
