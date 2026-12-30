import { describe, expect, it } from 'vitest';

import type { Enemy, Lesson } from '../../../src/core/battle/battle';
import { startBattle } from '../../../src/core/battle/fight';
import type { GameEvent } from '../../../src/core/state/events';
import { BattleModel, type BattleInput } from '../../../src/game/presenters/battle';
import { DialogueModel } from '../../../src/game/presenters/dialogue';
import { FieldModel } from '../../../src/game/presenters/field';
import { Session } from '../../../src/game/presenters/session';
import { hero } from '../../helpers/battle';
import { makeContent, makeState } from '../../helpers/world';

const plain = makeContent();
const round = (due: Lesson['rounds'][number]['due'], skillId = 'attack') => ({
  due,
  skillId,
  says: `Time for ${due}.`,
  how: `Choose ${due}.`,
});
const world = makeContent({
  scripts: { ...plain.scripts, leave: [{ op: 'battle', foes: ['Dummy'], background: 'cellar', rounds: null }] },
  enemies: {
    ...plain.enemies,
    Dummy: {
      ...(plain.enemies['Rat'] as Enemy),
      id: 'Dummy',
      name: 'The Dummy',
      hp: 50,
      moves: [],
      lesson: {
        begins: 'It swings into place.',
        level: 1,
        bag: { 'minor-potion': 1 },
        rounds: [round('attack', 'rear-up'), round('guard'), round('items'), round('skills'), round('flee')],
      },
    },
  },
});
const IDLE: BattleInput = { cursor: null, confirm: false, cancel: false, isHurrying: false };
const OK: BattleInput = { ...IDLE, confirm: true };
const STILL = { direction: null, pressed: null, confirm: false, cancel: false, map: false } as const;
const SETTINGS = { lettersPerSecond: Infinity, encounterRate: 1 };

const start = () => {
  const party = [hero(world, 'rowan', 30, { hp: 5 }), hero(world, 'wren', 30)];
  const outcome = startBattle(world, makeState(world, { party }), {
    foes: ['Dummy'],
    background: 'cellar',
    canFlee: false,
  });
  const session = new Session(world, outcome.state);
  const model = new BattleModel(session, outcome.events[0] as GameEvent);
  const listen = (): string[] => {
    const told: string[] = [];
    for (let turn = 0; turn < 200 && model.menu === null && !model.isWaiting; turn += 1) {
      model.update(50, IDLE, 100);
      told.push(model.words);
    }
    return told;
  };
  const pick = (id: string): void => {
    model.point('row', model.menu?.items.findIndex((item) => item.id === id) ?? 0);
    model.update(16, OK, 100);
  };
  /** Reads what the teacher says, up to the menu. */
  const hear = (): string => {
    listen();
    const { lines, isWaiting } = model;
    expect(isWaiting).toBe(true);
    model.update(16, OK, 100);
    return lines.join(' ');
  };
  const possible = (): readonly string[] =>
    (model.menu?.items ?? []).flatMap(({ id, reason }) => (reason === undefined ? [id] : []));
  return { model, session, listen, pick, hear, possible };
};

describe('a lesson on the screen', () => {
  it('begins in its own words, and the teacher has the next ones', () => {
    const { model, listen, hear } = start();
    expect(listen()).toContain('It swings into place.');
    expect(model.words).toBe('Time for attack.');
    expect(hear()).toBe('Time for attack.');
    // Only whoever takes the lesson is there, on the level it is meant for.
    expect(model.heroes.map(({ name, level }) => [name, level])).toEqual([['Rowan', 1]]);
  });

  it('offers one order at a time, and says how it is given', () => {
    const { model, listen, pick, hear, possible } = start();
    hear();
    expect(possible()).toEqual(['attack']);
    expect(model.lines).toEqual(['Choose attack.']);
    expect(model.words).toBe('Rowan, 40 of 40 HP, 10 of 10 MP. Choose attack. Attack');
    pick('guard');
    expect(model.lines).toEqual(['Not now. Choose attack.']);
    expect(model.words).toBe('Defend. Not now. Choose attack.');
    pick('attack');
    model.update(16, OK, 100);
    expect(hear()).toBe('Time for guard.');
    expect(possible()).toEqual(['guard']);
    // The line it begins on is not the one that is due, and says so.
    expect(model.words).toMatch(/MP\. Attack\. Not now\. Choose guard\.$/);
    pick('guard');
    expect(hear()).toBe('Time for items.');
    pick('items');
    expect(model.menu?.items.map(({ id }) => id)).toEqual(['minor-potion']);
    pick('minor-potion');
    model.update(16, OK, 100);
    expect(hear()).toBe('Time for skills.');
    expect(possible()).toEqual(['skills']);
    pick('skills');
    pick('smash');
    model.update(16, OK, 100);
    expect(hear()).toBe('Time for flee.');
    expect(possible()).toEqual(['flee']);
    pick('flee');
    expect(listen()).toContain('You get away!');
  });
});

describe('what the field shows of it', () => {
  it('is the whole party, also while one of them is busy', () => {
    const party = [hero(world, 'rowan', 2), hero(world, 'wren', 2)];
    const position = { mapId: 'field', x: 2, y: 3, facing: 'right' } as const;
    const session = new Session(world, makeState(world, { party, position }));
    const model = new FieldModel(session, [], new DialogueModel({}, 100));
    // Somebody who teaches is right in front of them.
    model.update(16, { ...STILL, direction: 'right', pressed: 'right' }, SETTINGS);
    const signals = model.update(1000, STILL, SETTINGS);
    expect(signals.map(({ type }) => type)).toContain('battleOpened');
    expect(session.state.party).toHaveLength(1);
    expect(model.followers.map(({ id }) => id)).toEqual(['follower-wren']);
  });

  it('is what everybody has learned, one after the other', () => {
    const party = [hero(world, 'rowan', 2), hero(world, 'wren', 2)];
    const session = new Session(world, makeState(world, { party }));
    const gain = { level: 2, stats: { hp: 5, mp: 0, strength: 2, toughness: 1, agility: 0, wisdom: 0 }, skillIds: ['sparks'] };
    const model = new FieldModel(
      session,
      [
        { type: 'xpGained', xp: 8 },
        { type: 'levelGained', index: 1, gain },
      ],
      new DialogueModel({}, 1000),
    );
    model.update(16, STILL, SETTINGS);
    expect(model.dialogue.pageText).toBe('You get 8 XP.');
    const signals = model.update(16, { ...STILL, confirm: true }, SETTINGS);
    expect(signals).toContainEqual({ type: 'sound', soundId: 'level-up' });
    expect(model.dialogue.pageText).toBe(
      'Wren reaches level 2! Max HP +5, Attack +2, Defence +1. New skill: sparks!',
    );
  });
});
