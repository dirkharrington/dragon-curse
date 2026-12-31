import { describe, expect, it } from 'vitest';

import type { Enemy, Formation } from '../../../src/core/battle/battle';
import type { Skill } from '../../../src/core/battle/effects';
import { startBattle } from '../../../src/core/battle/fight';
import type { GameEvent } from '../../../src/core/state/events';
import type { GameState } from '../../../src/core/state/state';
import { BattleModel, type BattleInput } from '../../../src/game/presenters/battle';
import { Session } from '../../../src/game/presenters/session';
import { hero } from '../../helpers/battle';
import { makeContent, makeState } from '../../helpers/world';

const plain = makeContent();
const [rat, attack, rowan] = [plain.enemies['Rat'], plain.skills['attack'], plain.heroes['rowan']];
if (!rat || !attack || !rowan) throw new Error('the test world is incomplete');

const skill = (id: string, changes: Partial<Skill>): Skill => ({ ...attack, id, ...changes });
const blast = (id: string, element: 'frost' | null, amount: number): Skill =>
  skill(id, { effects: [{ type: 'blast', amount, perWisdom: 0, element }] });
const big: Enemy = { ...rat, hp: 5000, attack: 1, agility: 1, moves: [{ skillId: 'rest', weight: 1 }] };
const heats = { by: 0.5, most: 2, grows: 'It glows.', cools: 'It hisses.' };
const world = makeContent({
  skills: {
    ...plain.skills,
    storm: { ...blast('storm', null, 6000), name: 'Storm' },
    chill: { ...blast('chill', 'frost', 1), name: 'Chill' },
    rest: skill('rest', { target: 'self', effects: [] }),
    rivet: skill('rivet', { target: 'self', effects: [{ type: 'mend' }] }),
    sting: { ...skill('sting', { effects: [{ type: 'afflict', status: 'poison', chance: 1 }] }), name: 'Sting' },
    forget: skill('forget', { effects: [{ type: 'afflict', status: 'unnamed', chance: 1 }] }),
  },
  enemies: {
    ...plain.enemies,
    Smith: { ...big, id: 'Smith', name: 'The Smith', heats },
    Phoenix: { ...big, id: 'Phoenix', name: 'The Phoenix', rises: { share: 0.5, says: 'It gets up again.' } },
    Knight: {
      ...big,
      id: 'Knight',
      name: 'The Knight',
      agility: 0,
      plates: { count: 2, blows: 1, blocks: 0.1, hastens: 0 },
      moves: [{ skillId: 'rivet', weight: 1 }],
    },
    Lamp: {
      ...big,
      id: 'Lamp',
      name: 'The Lamp',
      moves: [],
      phases: {
        rounds: 9,
        list: ['lit', 'dark'].map((light) => ({
          background: `lamp-${light}`,
          picture: `Lamp-${light}`,
          steel: 1,
          magic: 1,
          nears: 'Soon.',
          begins: 'Now.',
          moves: [{ skillId: 'rest', weight: 1 }],
        })),
      },
    },
    Eraser: { ...big, id: 'Eraser', moves: [{ skillId: 'forget', weight: 1 }] },
  } satisfies Record<string, Enemy>,
  heroes: {
    ...plain.heroes,
    rowan: { ...rowan, skills: ['storm', 'chill', 'sting'].map((skillId) => ({ level: 1, skillId })) },
  },
});

const IDLE: BattleInput = { cursor: null, confirm: false, cancel: false, isHurrying: false };
const strong = [hero(world, 'rowan', 20, { hp: 100, mp: 60 })];

const start = (formation: Partial<Formation>, changes: Partial<GameState> = {}) => {
  const outcome = startBattle(world, makeState(world, { party: strong, ...changes }), {
    foes: ['Rat'],
    background: 'cellar',
    canFlee: false,
    ...formation,
  });
  const session = new Session(world, outcome.state);
  const model = new BattleModel(session, outcome.events[0] as GameEvent);
  const listen = (): string[] => {
    const told: string[] = [];
    for (let turn = 0; turn < 200 && model.menu === null && !model.isWaiting; turn += 1) {
      model.update(50, IDLE, 100);
      const line = model.lines.join(' / ');
      if (line !== told.at(-1)) told.push(line);
    }
    return told;
  };
  const ok = (): void => {
    model.update(16, { ...IDLE, confirm: true }, 100);
  };
  const pick = (id: string): void => {
    model.menu?.select(model.menu.items.findIndex((item) => item.id === id));
    ok();
  };
  const cast = (skillId: string): string => {
    pick('skills');
    pick(skillId);
    ok();
    return listen().join(' | ');
  };
  listen();
  return { model, session, listen, pick, cast };
};

describe('an enemy that gets hotter', () => {
  it('can be seen to, until it is cold again', () => {
    const { model, listen, pick, cast } = start({ foes: ['Smith'] });
    const ailments = () => model.foes[0]?.ailments;
    expect(ailments()).toEqual([]);
    pick('guard');
    expect(listen()).toContain('It glows.');
    expect(ailments()).toEqual(['Hot']);
    pick('guard');
    listen();
    expect(ailments()).toEqual(['Red hot']);
    pick('attack');
    expect(model.lines).toEqual(['Aim at the Smith?', 'Red hot.']);
    model.update(16, { ...IDLE, cancel: true }, 100);
    expect(cast('chill')).toContain('It hisses.');
    expect(ailments()).toEqual([]);
  });

  it('is nothing any more once it is beaten', () => {
    const { model, listen, pick, cast } = start({ foes: ['Smith'] });
    pick('guard');
    listen();
    cast('storm');
    expect(model.foes[0]).toMatchObject({ isStanding: false, ailments: [] });
  });
});

describe('an enemy that gets up again', () => {
  it('stands there as if nothing had been wrong with it', () => {
    const { model, cast } = start({ foes: ['Phoenix'] });
    cast('sting');
    expect(model.foes[0]?.ailments).toEqual(['Poisoned']);
    expect(cast('storm')).toContain('It gets up again.');
    expect(model.foes[0]).toMatchObject({ isStanding: true, ailments: [], isPreparing: false });
  });
});

describe('armour that is mended', () => {
  it('is seen on the enemy', () => {
    const { model, listen, pick } = start({ foes: ['Knight'] });
    expect(model.foes[0]?.picture).toBe('Knight');
    pick('attack');
    model.update(16, { ...IDLE, confirm: true }, 100);
    const seen = new Set<string | undefined>();
    for (let turn = 0; turn < 200 && model.menu === null; turn += 1) {
      model.update(50, IDLE, 100);
      seen.add(model.foes[0]?.picture);
    }
    listen();
    expect([...seen]).toEqual(['Knight', 'Knight-1']);
    expect(model.foes[0]?.picture).toBe('Knight');
  });
});

describe('a hero without a name', () => {
  it('has that written next to them, and is not asked', () => {
    const party = [...strong, hero(world, 'wren', 20, { hp: 90 })];
    const { model, listen, pick } = start({ foes: ['Eraser'] }, { party });
    pick('guard');
    pick('guard');
    listen();
    const nameless = model.heroes.findIndex(({ ailments }) => ailments.includes('No name'));
    expect(nameless).toBeGreaterThanOrEqual(0);
    expect(model.activeHero).toBe(1 - nameless);
  });
});

describe('a fight that costs nothing', () => {
  const trial = { otherwise: 0 };

  it('can be left, and says so', () => {
    const { model, session, pick } = start({ trial });
    const flee = model.menu?.items.find(({ id }) => id === 'flee');
    expect(flee).toMatchObject({ detail: 'You can leave at any time. It costs nothing.' });
    expect(flee?.reason).toBeUndefined();
    // Whoever cannot see the screen hears it as well.
    for (let turn = 0; turn < 20 && model.menu?.selected !== flee; turn += 1) {
      model.update(16, { ...IDLE, cursor: 'down' }, 100);
    }
    expect(model.words).toBe('Flee. You can leave at any time. It costs nothing.');
    pick('flee');
    expect(session.state.battle).toBeNull();
  });

  it('goes on with the next enemies, who have nothing to do with those before', () => {
    const { model, cast } = start({ foes: ['Smith'], more: [['Rat', 'Knight'], ['Phoenix']], share: { health: 0.5, blows: 1 }, trial });
    expect(model.wave).toBe(0);
    expect(cast('storm')).toContain('Rat and the Knight appear!');
    expect(model.wave).toBe(1);
    expect(model.foes).toMatchObject([
      { enemyId: 'Rat', isStanding: true, picture: 'Rat' },
      { enemyId: 'Knight', isStanding: true, picture: 'Knight' },
    ]);
    // Whoever knows what to do does not have to say it again.
    expect(model.menu?.items[0]).toMatchObject({ id: 'same-again', detail: 'Rowan: Storm.' });
  });

  it('shows somebody who fights in several ways as they begin', () => {
    const { model, cast } = start({ more: [['Lamp']], trial });
    cast('storm');
    expect(model.foes).toMatchObject([{ enemyId: 'Lamp', picture: 'Lamp-lit' }]);
    expect(model.background).toBe('lamp-lit');
  });
});
