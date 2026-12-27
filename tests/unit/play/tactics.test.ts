import { describe, expect, it } from 'vitest';

import type { Battle, Conditions, Enemy } from '../../../src/core/battle/battle';
import type { Skill } from '../../../src/core/battle/effects';
import type { TemperId } from '../../../src/core/forge/tempers';
import { newPiece } from '../../../src/core/party/hero';
import type { GameState } from '../../../src/core/state/state';
import { careFor, dressing, forging, isPlain, needsRest, ordersFor, replyTo, shopping } from '../../../tools/play/tactics';
import { battleWith, hero } from '../../helpers/battle';
import { makeContent, makeState } from '../../helpers/world';

const content = makeContent();
const HIT = { type: 'skill', skillId: 'attack', target: 0 };
const GUARD = { type: 'guard' };
const BREAK = { ...HIT, skillId: 'breaker' };

/** The battle with something about it changed. */
const changed = (state: GameState, changes: (battle: Battle) => Partial<Battle>): GameState => {
  const battle = state.battle as Battle;
  return { ...state, battle: { ...battle, ...changes(battle) } };
};

const suffering = (state: GameState, ...conditions: Conditions[]): GameState =>
  changed(state, () => ({ conditions }));

describe('ordersFor', () => {
  it('strikes the weakest enemy who still stands', () => {
    const start = battleWith(content, ['Rat', 'Moth', 'Rat']);
    const state = changed(start, ({ foes }) => ({
      foes: foes.map((foe, index) => ({ ...foe, hp: [9, 0, 4][index] as number })),
    }));
    const party = [hero(content, 'wren')];
    expect(ordersFor(content, { ...state, party })).toEqual([{ ...HIT, target: 2 }]);
  });

  it('saves magic for bosses and for crowds', () => {
    const party = [hero(content, 'rowan', 2)];
    const orderAgainst = (...foes: string[]) => ordersFor(content, battleWith(content, foes, { party }))[0];
    expect(orderAgainst('Rat')).toEqual(HIT);
    expect(orderAgainst('Boss')).toMatchObject({ skillId: 'smash' });
    expect(orderAgainst('Rat', 'Rat', 'Rat')).toMatchObject({ skillId: 'sparks' });
  });

  it('guards after a warning, and when nothing else is possible', () => {
    const warned = changed(battleWith(content, ['Boss']), ({ foes }) => ({
      foes: foes.map((foe) => ({ ...foe, prepared: 'big-bite' })),
    }));
    expect(ordersFor(content, warned)).toEqual([{ type: 'guard' }]);
    const asleep = suffering(battleWith(content, ['Rat']), { sleep: 2 });
    expect(ordersFor(content, asleep)).toEqual([{ type: 'guard' }]);
    const fallen = battleWith(content, ['Rat'], {
      party: [hero(content, 'rowan', 1, { hp: 0 }), hero(content, 'wren')],
    });
    expect(ordersFor(content, fallen)).toEqual([{ type: 'guard' }, HIT]);
  });

  it('breaks a raised shield if one blow can do it, and guards behind its own if not', () => {
    const plan = content.heroes['rowan'] as NonNullable<(typeof content.heroes)[string]>;
    const smith = makeContent({
      heroes: {
        ...content.heroes,
        rowan: { ...plan, skills: [...plan.skills, { level: 1, skillId: 'breaker' }] },
      },
      skills: { ...content.skills, breaker: { ...content.skills['breaker'], cost: 2 } as never },
    });
    const orderBehind = (cover: number, prepared: string | null, from = smith, mp = 9) =>
      ordersFor(
        from,
        changed(battleWith(from, ['Knight'], { party: [hero(from, 'rowan', 1, { mp })] }), ({ foes }) => ({
          foes: foes.map((foe) => ({ ...foe, cover, prepared })),
        })),
      )[0];
    expect(orderBehind(3, 'big-bite')).toMatchObject({ skillId: 'breaker' });
    expect(orderBehind(3, null)).toMatchObject({ skillId: 'breaker' });
    expect(orderBehind(1, 'big-bite')).toEqual(HIT);
    expect(orderBehind(3, 'big-bite', smith, 1)).toEqual({ type: 'guard' });
    expect(orderBehind(3, 'big-bite', content)).toEqual({ type: 'guard' });
    const mute = suffering(battleWith(smith, ['Knight']), { silence: 2 });
    const behind = changed(mute, ({ foes }) => ({ foes: foes.map((foe) => ({ ...foe, cover: 3 })) }));
    expect(ordersFor(smith, behind)).toEqual([HIT]);
  });

  it('keeps enough magic to break the shield of a boss again', () => {
    const plan = content.heroes['rowan'] as NonNullable<(typeof content.heroes)[string]>;
    const smith = makeContent({
      heroes: {
        ...content.heroes,
        rowan: { ...plan, skills: [...plan.skills, { level: 1, skillId: 'breaker' }] },
      },
      skills: { ...content.skills, breaker: { ...content.skills['breaker'], cost: 2 } as never },
      enemies: { ...content.enemies, Knight: { ...content.enemies['Knight'], isBoss: true } as never },
    });
    const orderWith = (mp: number, foe = 'Knight') =>
      ordersFor(smith, battleWith(smith, [foe], { party: [hero(smith, 'rowan', 1, { mp })] }))[0];
    expect(orderWith(9)).toMatchObject({ skillId: 'smash' });
    expect(orderWith(8)).toEqual(HIT);
    expect(orderWith(8, 'Boss')).toMatchObject({ skillId: 'smash' });
  });

  it('takes the armour off a boss, with as much magic as it can spare for that', () => {
    const plated: Enemy = {
      ...(content.enemies['Boss'] as Enemy),
      plates: { count: 2, blows: 3, blocks: 0.3, hastens: 0 },
    };
    const armoured = makeContent({
      skills: { ...content.skills, breaker: { ...(content.skills['breaker'] as Skill), cost: 5 } },
      enemies: { ...content.enemies, Boss: plated },
      heroes: { ...content.heroes, rowan: { ...(content.heroes['rowan'] as NonNullable<(typeof content.heroes)[string]>), skills: [{ level: 1, skillId: 'breaker' }] } },
    });
    const ordersWith = (changes: Partial<Battle['foes'][number]>, mp = 50) => {
      const state = battleWith(armoured, ['Boss'], { party: [hero(armoured, 'rowan', 9, { hp: 90, mp })] });
      const battle = state.battle as Battle;
      return ordersFor(armoured, { ...state, battle: { ...battle, foes: battle.foes.map((foe) => ({ ...foe, ...changes })) } });
    };
    expect(ordersWith({})).toEqual([BREAK]);
    expect(ordersWith({}, 0)).toEqual([HIT]);
    // It would do no good now to lower the guard.
    expect(ordersWith({ prepared: 'big-bite' })).toEqual([GUARD]);
  });

  describe('against somebody special', () => {
    const plan = content.heroes['wren'] as NonNullable<(typeof content.heroes)[string]>;
    const skills = [
      { level: 1, skillId: 'torch' },
      { level: 1, skillId: 'smash' },
      { level: 1, skillId: 'sparks' },
    ];
    /** A world in which both heroes know fire, and the boss is not like the others. */
    const worldWith = (boss: Partial<Enemy>, skillsToo: Partial<typeof content.skills> = {}) =>
      makeContent({
        heroes: { rowan: { ...plan, id: 'rowan', skills }, wren: { ...plan, skills } },
        skills: {
          ...content.skills,
          torch: {
            ...content.skills['smash'],
            id: 'torch',
            effects: [{ type: 'strike', power: 1.2, element: 'fire' }],
          } as never,
          ...(skillsToo as typeof content.skills),
        },
        enemies: { ...content.enemies, Boss: { ...content.enemies['Boss'], ...boss } as never },
      });
    const ordersIn = (world: typeof content, temper: TemperId | null = null, wisdom = 9) => {
      const party = ['rowan', 'wren'].map((id) => {
        const one = hero(world, id, 1, { mp: wisdom });
        return { ...one, gear: { ...one.gear, weapon: { ...newPiece('hammer'), temper } } };
      });
      return ordersFor(world, battleWith(world, ['Boss'], { party })).map((order) =>
        order.type === 'skill' ? order.skillId : order.type,
      );
    };

    it('burns what grows back, once a round', () => {
      expect(ordersIn(worldWith({}))).toEqual(['smash', 'smash']);
      expect(ordersIn(worldWith({ regrowth: 0.1 }))).toEqual(['sparks', 'smash']);
      // A burning blade does it with every blow, so nothing has to be done about it.
      expect(ordersIn(worldWith({ regrowth: 0.1 }), 'ember')).toEqual(['smash', 'smash']);
    });

    it('knows that a burning blade does not set magic on fire', () => {
      const plain = {
        ...content.skills['sparks'],
        effects: [{ type: 'blast', amount: 10, perWisdom: 1, element: null }],
      };
      const world = worldWith({ defence: 24, regrowth: 0.1 }, { sparks: plain as never });
      expect(ordersIn(world, 'ember')).toEqual(['smash', 'sparks']);
    });

    it('uses what hurts most', () => {
      expect(ordersIn(worldWith({ defence: 0 }))).toEqual(['smash', 'smash']);
      expect(ordersIn(worldWith({ defence: 24 }))).toEqual(['sparks', 'sparks']);
      expect(ordersIn(worldWith({ defence: 0, elements: { fire: 1.5 } }))).toEqual(['sparks', 'sparks']);
    });

    it('notices what does not get through for now', () => {
      const phase = { background: 'cellar', moves: [], steel: 1, magic: 0.1, nears: '', begins: '' };
      const lit = { rounds: 2, list: [phase, { ...phase, steel: 0.1, magic: 1 }] };
      const dark = { rounds: 2, list: [...lit.list].reverse() };
      expect(ordersIn(worldWith({ phases: lit }))).toEqual(['smash', 'smash']);
      expect(ordersIn(worldWith({ phases: dark }))).toEqual(['sparks', 'sparks']);
    });
  });

  describe('with nothing getting through for now', () => {
    const PHASE = { background: 'cellar', moves: [], nears: '', begins: '' };
    /** The order of a hero whose blows and magic do a share of what they will do later. */
    const orderAt = (share: number, changes: Partial<GameState> = {}) => {
      const list = [
        { ...PHASE, steel: share, magic: share },
        { ...PHASE, steel: 1, magic: 1 },
      ];
      const Boss = { ...content.enemies['Boss'], phases: { rounds: 2, list } } as never;
      const world = makeContent({ enemies: { ...content.enemies, Boss } });
      return ordersFor(world, battleWith(world, ['Boss'], changes))[0];
    };

    it('saves its magic, and its strength when even a blow is in vain', () => {
      expect(orderAt(0.5)).toMatchObject({ skillId: 'smash' });
      expect(orderAt(0.25)).toEqual(HIT);
      expect(orderAt(0.1)).toEqual({ type: 'guard' });
    });

    it('looks after smaller wounds in the meantime', () => {
      const party = [hero(content, 'rowan', 1, { hp: 22 })];
      expect(orderAt(1, { party })).toMatchObject({ skillId: 'smash' });
      expect(orderAt(0.1, { party })).toMatchObject({ skillId: 'mend' });
    });
  });

  describe('with somebody who looks after everyone', () => {
    const plan = content.heroes['wren'] as NonNullable<(typeof content.heroes)[string]>;
    const smash = content.skills['smash'] as NonNullable<(typeof content.skills)[string]>;
    /** A world in which Wren knows a few skills more. */
    const worldWhere = (...skills: string[]) =>
      makeContent({
        heroes: { ...content.heroes, wren: { ...plan, skills: skills.map((skillId) => ({ level: 1, skillId })) } },
        skills: {
          ...content.skills,
          haven: {
            ...smash,
            id: 'haven',
            target: 'all-allies',
            effects: [{ type: 'afflict', status: 'shielded', chance: 1 }],
          },
          rouse: { ...smash, id: 'rouse', target: 'one-ally', effects: [{ type: 'revive', share: 0.5 }] },
        },
      });
    const wren = (changes = {}) => hero(content, 'wren', 1, { mp: 9, ...changes });

    it('helps everyone at once, if more than one needs it', () => {
      const world = worldWhere('choir');
      const ordersOf = (...hp: [number, number]) =>
        ordersFor(
          world,
          battleWith(world, ['Rat'], { party: [wren({ hp: hp[0] }), hero(world, 'rowan', 1, { hp: hp[1] })] }),
        );
      expect(ordersOf(15, 10)).toEqual([{ type: 'skill', skillId: 'choir', target: 0 }, HIT]);
      expect(ordersOf(30, 10)).toEqual([HIT, { type: 'skill', skillId: 'mend', target: 1 }]);
      const hurt = battleWith(world, ['Rat'], {
        party: [wren({ hp: 15 }), hero(world, 'rowan', 1, { hp: 10, mp: 0 })],
      });
      expect(ordersFor(world, suffering(hurt, { silence: 2 }, {}))).toEqual([HIT, HIT]);
    });

    it('keeps enough magic to do that again', () => {
      const world = worldWhere('choir', 'smash');
      const orderWith = (mp: number) =>
        ordersFor(world, battleWith(world, ['Boss'], { party: [wren({ mp })] }))[0];
      expect(orderWith(6)).toMatchObject({ skillId: 'smash' });
      expect(orderWith(5)).toEqual(HIT);
    });

    it('finds shelter from a boss, once', () => {
      const world = worldWhere('haven');
      const against = (foe: string) => battleWith(world, [foe], { party: [wren(), wren()] });
      const shelter = { type: 'skill', skillId: 'haven', target: 0 };
      expect(ordersFor(world, against('Boss'))).toEqual([shelter, HIT]);
      expect(ordersFor(world, against('Rat'))).toEqual([HIT, HIT]);
      expect(ordersFor(world, suffering(against('Boss'), { shielded: 2 }, {}))).toEqual([HIT, HIT]);
      expect(ordersFor(world, suffering(against('Boss'), { silence: 2 }, { silence: 2 }))).toEqual([HIT, HIT]);
    });

    it('wakes the fallen without a potion, if it can speak', () => {
      const world = worldWhere('rouse');
      const party = [hero(world, 'rowan', 1, { hp: 0 }), wren()];
      const start = battleWith(world, ['Rat'], { party, bag: { emberwake: 1 } });
      expect(ordersFor(world, start)[1]).toEqual({ type: 'skill', skillId: 'rouse', target: 0 });
      expect(ordersFor(world, suffering(start, {}, { silence: 2 }))[1]).toEqual({
        type: 'item',
        itemId: 'emberwake',
        target: 0,
      });
    });
  });

  it('wakes whoever has fallen, once', () => {
    const party = [
      hero(content, 'rowan', 1, { hp: 4 }),
      hero(content, 'wren', 1, { hp: 0 }),
      hero(content, 'wren', 1),
    ];
    const start = battleWith(content, ['Rat'], { party, bag: { emberwake: 2, 'minor-potion': 1 } });
    expect(ordersFor(content, start)).toEqual([
      { type: 'item', itemId: 'emberwake', target: 1 },
      { type: 'guard' },
      { type: 'item', itemId: 'minor-potion', target: 0 },
    ]);
  });

  it('helps with the smallest thing that is enough', () => {
    const party = [hero(content, 'rowan', 1, { hp: 8 })];
    const bag = { 'minor-potion': 1, tonic: 1 };
    expect(ordersFor(content, battleWith(content, ['Rat'], { party, bag }))).toEqual([
      { type: 'item', itemId: 'minor-potion', target: 0 },
    ]);
    // Without a potion, a little magic is better than nothing.
    expect(ordersFor(content, battleWith(content, ['Rat'], { party }))).toEqual([
      { type: 'skill', skillId: 'mend', target: 0 },
    ]);
    const silenced = suffering(battleWith(content, ['Rat'], { party }), { silence: 2 });
    expect(ordersFor(content, silenced)).toEqual([HIT]);
  });

  it('helps everyone once, and does not drink one potion twice', () => {
    const party = [
      hero(content, 'wren', 1, { hp: 5 }),
      hero(content, 'rowan', 1, { hp: 4 }),
      hero(content, 'wren', 1),
    ];
    const start = battleWith(content, ['Rat'], { party, bag: { 'minor-potion': 1 } });
    expect(ordersFor(content, start)).toEqual([
      { type: 'item', itemId: 'minor-potion', target: 1 },
      { type: 'skill', skillId: 'mend', target: 0 },
      HIT,
    ]);
  });

  it('needs a battle', () => {
    expect(() => ordersFor(content, makeState(content))).toThrow('no battle');
  });
});

describe('isPlain', () => {
  const party = [hero(content, 'rowan'), { ...hero(content, 'wren'), hp: 0 }];
  const state = makeState(content, { party });

  it('is a round in which everybody who stands just strikes', () => {
    expect(isPlain(state, [HIT, GUARD] as never)).toBe(true);
    expect(isPlain(state, [BREAK, HIT] as never)).toBe(false);
    expect(isPlain(state, [GUARD, HIT] as never)).toBe(false);
  });

  it('takes somebody who can strike', () => {
    expect(isPlain(state, [])).toBe(false);
  });
});

describe('replyTo', () => {
  const riddles: Enemy['riddles'] = {
    every: 2,
    list: [
      { question: 'What?', answers: ['This', 'That', 'Neither'], right: 2 },
      { question: 'Who?', answers: ['You', 'Me', 'Nobody'], right: 0 },
    ],
    right: { says: 'Yes.', gives: ['stun'] },
    wrong: { says: 'No.', gives: ['roused'] },
  };
  const curious = makeContent({
    enemies: { ...content.enemies, Boss: { ...(content.enemies['Boss'] as Enemy), riddles } },
  });
  const state = battleWith(curious, ['Boss']);
  const asked = (index: number, hp = 20, round = 1): GameState => {
    const battle = state.battle as Battle;
    const foes = [{ ...(battle.foes[0] as Battle['foes'][number]), hp }];
    return { ...state, battle: { ...battle, foes, round, riddle: { foe: 0, index } } };
  };

  it('gives orders, or the right answer', () => {
    expect(replyTo(curious, state)).toEqual({ type: 'fight', orders: ordersFor(curious, state) });
    expect(replyTo(curious, asked(0))).toEqual({ type: 'answer', option: 2 });
    expect(replyTo(curious, asked(1))).toEqual({ type: 'answer', option: 0 });
  });

  it('can guess, and is right as often as chance has it', () => {
    // Even if there are always as many rounds between two questions as there are answers.
    const options = [20, 16, 12].map((hp, time) => replyTo(curious, asked(0, hp, 3 * (time + 1)), true));
    expect(new Set(options.map((reply) => reply.type === 'answer' && reply.option))).toEqual(new Set([0, 1, 2]));
  });
});

describe('careFor', () => {
  const wounded = (hp: number, changes: Partial<GameState> = {}, mp = 10): GameState =>
    makeState(content, { party: [hero(content, 'rowan', 1, { hp, mp })], ...changes });

  it('uses magic first, and potions only for bad wounds', () => {
    const bag = { 'minor-potion': 1 };
    expect(careFor(content, wounded(20, { bag }))).toMatchObject({ type: 'useSkill', skillId: 'mend' });
    expect(careFor(content, wounded(20, { bag }, 0))).toBeNull();
    expect(careFor(content, wounded(10, { bag }, 0))).toEqual({
      type: 'useItem',
      itemId: 'minor-potion',
      target: 0,
    });
    expect(careFor(content, wounded(10, {}, 0))).toBeNull();
  });

  it('leaves the healthy and the fallen alone', () => {
    expect(careFor(content, wounded(40))).toBeNull();
    const party = [hero(content, 'wren', 1, { hp: 0 }), hero(content, 'wren', 1, { hp: 15 })];
    expect(careFor(content, makeState(content, { party }))).toBeNull();
    const fallenHealer = [hero(content, 'rowan', 1, { hp: 0 }), hero(content, 'wren', 1, { hp: 15 })];
    expect(careFor(content, makeState(content, { party: fallenHealer }))).toBeNull();
  });

  it('knows when it is time to rest', () => {
    expect(needsRest(content, wounded(10))).toBe(true);
    expect(needsRest(content, wounded(30))).toBe(false);
  });
});

describe('dressing', () => {
  it('puts on whatever is better', () => {
    const state = makeState(content, {
      armoury: [newPiece('bow'), newPiece('sword'), newPiece('vest')],
    });
    expect(dressing(content, state)).toEqual({ type: 'equip', hero: 0, slot: 'weapon', piece: 1 });
    const party = [hero(content, 'wren')];
    expect(dressing(content, { ...state, party })).toMatchObject({ slot: 'weapon', piece: 0 });
    expect(dressing(content, makeState(content))).toBeNull();
  });

  it('knows that whoever lives by magic does not need a hard blow', () => {
    const plan = content.heroes['rowan'] as NonNullable<(typeof content.heroes)[string]>;
    const sage = { ...plan, growth: { ...plan.growth, wisdom: 3 }, gear: {} };
    const staff = { ...content.items['sword'], id: 'staff', bonus: { attack: 1, wisdom: 4 } };
    const world = (rowan: typeof plan) =>
      makeContent({
        heroes: { ...content.heroes, rowan },
        items: { ...content.items, staff: staff as never },
      });
    const choice = (from: ReturnType<typeof world>) =>
      dressing(from, makeState(from, { armoury: [newPiece('sword'), newPiece('staff')] }));
    expect(choice(world(sage))).toMatchObject({ slot: 'weapon', piece: 1 });
    expect(choice(world(plan))).toMatchObject({ slot: 'weapon', piece: 0 });
  });
});

describe('forging', () => {
  const visiting = (changes: Partial<GameState>): GameState =>
    makeState(content, { gold: 100, bag: { scrap: 9, fang: 2 }, ...changes });
  const wearing = (weapon: number, armour: number): Partial<GameState> => {
    const one = hero(content, 'rowan');
    const [hammer, vest] = [newPiece('hammer'), newPiece('vest')];
    const gear = { ...one.gear, weapon: { ...hammer, level: weapon }, armour: { ...vest, level: armour } };
    return { party: [{ ...one, gear }] };
  };

  it('improves what is worn, the worst first', () => {
    expect(forging(content, visiting({}))).toEqual({ type: 'upgrade', place: { hero: 0, slot: 'weapon' } });
    expect(forging(content, visiting(wearing(1, 0)))).toMatchObject({ place: { slot: 'armour' } });
    expect(forging(content, visiting(wearing(1, 5)))).toMatchObject({ place: { slot: 'weapon' } });
  });

  it('stops when something is missing, or the gold for a bed would go', () => {
    expect(forging(content, visiting({ bag: {} }))).toBeNull();
    expect(forging(content, visiting({ gold: 20 }))).toBeNull();
    expect(forging(content, visiting(wearing(5, 5)))).toBeNull();
  });
});

describe('shopping', () => {
  const shop = { id: 'stall', name: 'Stall', stock: ['minor-potion', 'sword', 'vest'] };
  const buying = (changes: Partial<GameState>, stock = shop.stock) =>
    shopping(content, makeState(content, changes), { ...shop, stock });

  it('buys gear first, then potions, and keeps enough for a bed', () => {
    expect(buying({ gold: 100 })).toEqual({ type: 'buy', itemId: 'vest', count: 1 });
    expect(buying({ gold: 100, armoury: [newPiece('vest')] })).toMatchObject({ itemId: 'sword' });
    expect(buying({ gold: 55 })).toMatchObject({ itemId: 'minor-potion' });
    expect(buying({ gold: 20 })).toBeNull();
  });

  it('buys potions that are worth drinking', () => {
    const grown = { party: [hero(content, 'rowan', 40)], gold: 500, armoury: [newPiece('vest')] };
    const strong = makeContent({
      items: {
        ...content.items,
        potion: { ...content.items['minor-potion'], id: 'potion', effects: [{ type: 'heal', amount: 100, perWisdom: 0 }] } as never,
      },
    });
    const stock = ['minor-potion', 'potion'];
    const buyingIn = (changes: Partial<GameState>) =>
      shopping(strong, makeState(strong, changes), { ...shop, stock });
    expect(buyingIn({ gold: 55 })).toMatchObject({ itemId: 'minor-potion' });
    expect(buyingIn(grown)).toMatchObject({ itemId: 'potion' });
    // The strongest there is has to do.
    expect(shopping(strong, makeState(strong, grown), { ...shop, stock: ['minor-potion'] })).toMatchObject({
      itemId: 'minor-potion',
    });
  });

  it('keeps something for whoever falls, if there is anybody to give it', () => {
    const party = [hero(content, 'rowan'), hero(content, 'wren')];
    expect(buying({ gold: 55 }, ['emberwake'])).toBeNull();
    expect(buying({ gold: 55, party }, ['emberwake'])).toMatchObject({ itemId: 'emberwake' });
    expect(buying({ gold: 55, party, bag: { emberwake: 1 } }, ['emberwake'])).toBeNull();
    const four = [...party, hero(content, 'wren'), hero(content, 'wren')];
    expect(buying({ gold: 55, party: four, bag: { emberwake: 1 } }, ['emberwake'])).not.toBeNull();
  });

  it('buys what the next step at the forge still lacks', () => {
    const stock = ['fang', 'scrap'];
    expect(buying({ gold: 55 }, stock)).toMatchObject({ itemId: 'scrap' });
    expect(buying({ gold: 55, bag: { scrap: 2 } }, stock)).toBeNull();
    // What the first piece needs is not there for the second one any more.
    const one = hero(content, 'rowan');
    const party = [{ ...one, gear: { ...one.gear, armour: newPiece('vest') } }];
    expect(buying({ gold: 55, party, bag: { scrap: 3 } }, stock)).toMatchObject({ itemId: 'scrap' });
    expect(buying({ gold: 40, party, bag: { scrap: 3 } }, stock)).toBeNull();
  });

  it('wants nothing it has enough of or cannot use', () => {
    expect(buying({ gold: 55, bag: { 'minor-potion': 2 } })).toBeNull();
    expect(buying({ gold: 100 }, ['bow', 'tonic'])).toBeNull();
    const plenty = makeContent({
      items: {
        ...content.items,
        'minor-potion': { ...content.items['feast'], id: 'minor-potion' } as never,
      },
    });
    const full = makeState(plenty, { gold: 55, bag: { 'minor-potion': 5 } });
    expect(shopping(plenty, full, shop)).toBeNull();
  });
});
