import { describe, expect, it } from 'vitest';

import { progressOf, provenBy, type Award, type Proof } from '../../../src/core/awards/awards';
import { NO_NOTES, SHORT_FIGHT, watchFeats, type FeatId, type FeatNotes } from '../../../src/core/awards/feats';
import type { Enemy, Formation, Order } from '../../../src/core/battle/battle';
import { startBattle } from '../../../src/core/battle/fight';
import { perform } from '../../../src/core/engine';
import { newPiece, powerOf, xpForLevel, type Hero } from '../../../src/core/party/hero';
import type { Command, GameEvent } from '../../../src/core/state/events';
import type { GameState } from '../../../src/core/state/state';
import type { GameContent } from '../../../src/content/types';
import { ATTACK_FIRST, battleWith, cast, drink, GUARD_UP, hero, withLuck } from '../../helpers/battle';
import { makeContent, makeState } from '../../helpers/world';

const plain = makeContent();
const [rat, boss] = [plain.enemies['Rat'], plain.enemies['Boss']];
if (!rat || !boss) throw new Error('the test world is incomplete');

const isSet = (flag: string) => ({ flag, isSet: true });

describe('what a game proves', () => {
  const content = makeContent({
    enemies: { Rat: rat, Boss: boss, Shade: { ...rat, id: 'Shade', isListed: false } },
    secrets: ['a', 'b', 'c'].map((id) => ({ id, name: id, place: '', about: '', found: id, clues: [] })),
    quests: ['tea', 'cake'].map((id) => ({
      id,
      name: id,
      from: 'Tilda',
      notes: [{ when: [], text: 'Go.', region: 'Here' }],
      done: [isSet(`${id}-done`)],
    })),
  });
  const progress = (proof: Proof, changes: Partial<GameState> = {}) => {
    const { have, want } = progressOf(content, makeState(content, changes), proof);
    return `${have} of ${want}`;
  };
  const count = (of: Extract<Proof, { type: 'count' }>['of'], least: number): Proof => ({ type: 'count', of, least });

  it('looks at what has happened in the story', () => {
    const letters: Proof = { type: 'flags', flags: ['one', 'two'] };
    expect(progress(letters)).toBe('0 of 2');
    expect(progress(letters, { flags: { one: true, three: true } })).toBe('1 of 2');
    expect(progress(letters, { flags: { one: true, two: true } })).toBe('2 of 2');
  });

  it('knows that a chapter is over when the next one has begun', () => {
    const second: Proof = { type: 'chapter', chapter: 2 };
    expect(progress(second, { chapter: 2 })).toBe('0 of 1');
    expect(progress(second, { chapter: 3 })).toBe('1 of 1');
    expect(progress(second, { chapter: 7 })).toBe('1 of 1');
  });

  it('counts what was found, done and met', () => {
    expect(progress(count('secrets', 2), { flags: { a: true } })).toBe('1 of 2');
    expect(progress(count('quests', 2), { flags: { 'tea-done': true } })).toBe('1 of 2');
    // A shade is not in the journal.
    expect(progress(count('creatures', 2), { beaten: { Rat: 9, Shade: 1 } })).toBe('1 of 2');
    expect(progress(count('beaten', 500), { beaten: { Rat: 9, Shade: 1 } })).toBe('10 of 500');
    const seen = { field: [], shed: [] } as unknown as GameState['seen'];
    expect(progress(count('places', 50), { seen })).toBe('2 of 50');
  });

  it('counts steps, gold and levels, and never more than it takes', () => {
    expect(progress(count('steps', 100), { steps: 99 })).toBe('99 of 100');
    expect(progress(count('steps', 100), { steps: 4000 })).toBe('100 of 100');
    expect(progress(count('gold', 100), { gold: 12 })).toBe('12 of 100');
    const party = [hero(content, 'rowan', 3), hero(content, 'wren', 7)];
    expect(progress(count('level', 60), { party })).toBe('7 of 60');
  });

  it('looks at gear that is worn, and at gear that is not', () => {
    const good = { ...newPiece('sword'), level: 5 };
    const keen = { ...newPiece('sword'), temper: 'keen' as const };
    const gear = { weapon: good, armour: newPiece('vest'), shield: null, charm: null };
    const game = { party: [hero(content, 'rowan', 1, { gear })], armoury: [good, keen] };
    expect(progress(count('finished', 3), game)).toBe('2 of 3');
    expect(progress(count('worn', 3), game)).toBe('1 of 3');
    expect(progress(count('tempered', 3), game)).toBe('1 of 3');
  });

  it('asks the whole party, even while only one of them takes a lesson', () => {
    const state = battleWith(content, ['Rat'], { party: [hero(content, 'rowan', 2)] });
    const kept = { party: [hero(content, 'rowan', 9)], bag: {} };
    const battle = state.battle && { ...state.battle, kept };
    expect(progress(count('level', 60), { ...state, battle })).toBe('9 of 60');
  });

  it('proves no feat, which has to be seen', () => {
    expect(progress({ type: 'feat', feat: 'was-beaten' })).toBe('0 of 1');
  });

  it('picks the awards that it proves', () => {
    const award = (id: string, proof: Proof): Award => ({ id, name: id, kind: 'story', task: '', about: '', proof });
    const awards = [
      award('steps', count('steps', 5)),
      award('gold', count('gold', 5)),
      award('fled', { type: 'feat', feat: 'was-beaten' }),
    ];
    expect(provenBy(content, makeState(content, { steps: 5, gold: 4 }), awards).map(({ id }) => id)).toEqual(['steps']);
  });
});

describe('what has to be seen', () => {
  const tough = { attack: 0, hp: 30, moves: [{ skillId: 'attack', weight: 1 }] } as const;
  const riddles: Enemy['riddles'] = {
    every: 2,
    list: [{ question: 'What?', answers: ['This', 'That'], right: 0 }],
    right: { says: 'Yes.', gives: [] },
    wrong: { says: 'No.', gives: [] },
  };
  const content = makeContent({
    enemies: {
      ...plain.enemies,
      Rat: { ...rat, hp: 1 },
      Ogre: { ...rat, id: 'Ogre', hp: 9999, attack: 999, agility: 0 },
      Chief: { ...boss, ...tough, id: 'Chief' },
      Asker: { ...boss, ...tough, id: 'Asker', hp: 60, riddles },
    },
  });
  const strong = (id: string, changes: Partial<Hero> = {}): Hero => {
    const one = hero(content, id, 20, changes);
    const { maxHp, maxMp } = powerOf(content, one);
    return { ...one, hp: maxHp, mp: maxMp, ...changes };
  };
  const pair = [strong('rowan'), strong('wren')];

  /** Plays a game while somebody watches. */
  class Watched {
    readonly feats: FeatId[] = [];
    #notes: FeatNotes = NO_NOTES;

    constructor(
      public state: GameState,
      private readonly world: GameContent = content,
      begun: readonly GameEvent[] = [],
    ) {
      this.#see(state, { type: 'continue' }, begun);
    }

    do(command: Command): this {
      const { state, events } = perform(this.world, this.state, command);
      this.#see(this.state, command, events);
      this.state = state;
      return this;
    }

    fight(...orders: readonly Order[]): this {
      return this.do({ type: 'fight', orders });
    }

    #see(before: GameState, command: Command, events: readonly GameEvent[]): void {
      const { notes, feats } = watchFeats(this.world, this.#notes, before, command, events);
      this.#notes = notes;
      this.feats.push(...feats);
    }
  }

  /** Somebody watches from the first moment of a battle on. */
  const watched = (foes: readonly string[], changes: Partial<GameState> = {}, plan: Partial<Formation> = {}): Watched => {
    const formation = { foes, background: 'cellar', canFlee: true, ...plan };
    const { state, events } = startBattle(content, makeState(content, { party: pair, ...changes }), formation);
    return new Watched(state, content, events);
  };
  const untilOver = (game: Watched, ...orders: readonly Order[]): Watched => {
    for (let round = 0; round < 50 && game.state.battle !== null; round += 1) {
      game.fight(...orders);
    }
    expect(game.state.battle).toBeNull();
    return game;
  };
  const both = [ATTACK_FIRST, ATTACK_FIRST] as const;

  it('sees a boss beaten quickly, without a loss and with the bag shut', () => {
    expect(untilOver(watched(['Chief']), ...both).feats).toEqual(['nobody-fell', 'bag-shut', 'short-fight']);
  });

  it('cares about bosses only', () => {
    expect(untilOver(watched(['Rat']), ...both).feats).toEqual([]);
  });

  it('sees a boss that only comes later', () => {
    expect(untilOver(watched(['Rat'], {}, { more: [['Chief']] }), ...both).feats).toContain('nobody-fell');
  });

  it('counts the rounds of everybody who came', () => {
    const slow = watched(['Chief']);
    for (let round = 1; round < SHORT_FIGHT; round += 1) {
      slow.fight(GUARD_UP, GUARD_UP);
    }
    // An order that is impossible is no round.
    slow.fight(cast('moon'), GUARD_UP);
    const slower = watched(['Chief']);
    for (let round = 1; round <= SHORT_FIGHT; round += 1) {
      slower.fight(GUARD_UP, GUARD_UP);
    }
    const finish = (game: Watched): readonly FeatId[] => {
      const { battle } = game.state;
      game.state = { ...game.state, battle: battle && { ...battle, foes: battle.foes.map((foe) => ({ ...foe, hp: 1 })) } };
      return game.fight(...both).feats;
    };
    expect(finish(slow)).toContain('short-fight');
    expect(finish(slower)).toEqual(['nobody-fell', 'bag-shut']);
  });

  it('does not praise somebody who stood alone for not losing anybody', () => {
    expect(untilOver(watched(['Chief'], { party: [strong('rowan')] }), ATTACK_FIRST).feats).not.toContain('nobody-fell');
  });

  it('remembers who fell, even when they got up again', () => {
    const party = [strong('rowan'), strong('wren', { hp: 1, gear: { weapon: null, armour: null, shield: null, charm: null } })];
    const game = withLuck(
      (rng) => {
        const one = watched(['Chief'], { party, rng, bag: { emberwake: 1 } });
        const { battle } = one.state;
        one.state = { ...one.state, battle: battle && { ...battle, conditions: [{}, { poison: 3 }] } };
        return one.fight(GUARD_UP, GUARD_UP);
      },
      ({ state }) => state.party[1]?.hp === 0 && state.battle !== null,
    );
    game.fight(drink('emberwake', 1), GUARD_UP);
    expect(untilOver(game, ...both).feats).toEqual(['short-fight']);
  });

  it('notices what comes out of the bag', () => {
    const game = watched(['Chief'], { bag: { feast: 1 } }).fight(drink('feast'), GUARD_UP);
    expect(untilOver(game, ...both).feats).not.toContain('bag-shut');
  });

  it('listens to the answers', () => {
    const asked = (option: number): Watched => {
      const game = watched(['Asker']);
      for (let round = 0; round < 50 && game.state.battle !== null; round += 1) {
        if (game.state.battle.riddle === null) {
          game.fight(...(round < 3 ? [GUARD_UP, GUARD_UP] : both));
        } else {
          game.do({ type: 'answer', option });
        }
      }
      return game;
    };
    expect(asked(0).feats).toContain('no-wrong-answer');
    expect(asked(1).feats).not.toContain('no-wrong-answer');
    // Nobody has answered a boss who never got to ask.
    expect(untilOver(watched(['Chief']), ...both).feats).not.toContain('no-wrong-answer');
  });

  it('sees a fight won with bare hands', () => {
    const bare = { weapon: null, armour: newPiece('vest'), shield: null, charm: null };
    const party = [strong('rowan', { gear: bare }), strong('wren', { gear: bare })];
    expect(untilOver(watched(['Rat'], { party }), ...both).feats).toEqual(['bare-hands']);
    expect(untilOver(watched(['Rat'], { party: [party[0] as Hero, { ...strong('wren'), gear: { ...bare, weapon: newPiece('bow') } }] }), ...both).feats).toEqual([]);
  });

  describe('running away', () => {
    const four = [...pair, ...pair];
    const run = (foes: readonly string[], changes: Partial<GameState>, plan: Partial<Formation> = {}): Watched =>
      withLuck(
        (rng) => watched(foes, { rng, ...changes }, plan).do({ type: 'flee' }),
        ({ state }) => state.battle === null,
      );

    it('is an award when four of them run from one', () => {
      expect(run(['Rat'], { party: four }).feats).toEqual(['ran-from-one']);
    });

    it('is none when there is a reason', () => {
      expect(run(['Rat', 'Rat'], { party: four }).feats).toEqual([]);
      expect(run(['Rat'], { party: four }, { more: [['Rat']] }).feats).toEqual([]);
      expect(run(['Rat'], { party: pair }).feats).toEqual([]);
    });

    it('is none from a fight that costs nothing', () => {
      const script = { scriptId: 'duel', line: 0 } as unknown as GameState['script'];
      expect(run(['Rat'], { party: four, script }, { trial: { otherwise: 1 } }).feats).toEqual([]);
    });
  });

  it('sees them beaten, unless it costs nothing', () => {
    const weak = [hero(content, 'rowan', 1, { hp: 1 })];
    expect(untilOver(watched(['Ogre'], { party: weak }), ATTACK_FIRST).feats).toEqual(['was-beaten']);
    const script = { scriptId: 'duel', line: 0 } as unknown as GameState['script'];
    const trial = untilOver(watched(['Ogre'], { party: weak, script }, { trial: { otherwise: 1 } }), ATTACK_FIRST);
    expect(trial.feats).toEqual([]);
  });

  describe('a bed', () => {
    const world = makeContent({
      scripts: {
        ...plain.scripts,
        inn: [{ op: 'pay', amount: 5, target: 9 }, { op: 'say', speaker: null, text: 'Good night.' }, { op: 'rest' }],
        sofa: [{ op: 'rest' }],
        tip: [{ op: 'pay', amount: 5, target: 9 }],
      } as unknown as GameContent['scripts'],
      maps: Object.fromEntries(
        Object.entries(plain.maps).map(([id, one]) => [
          id,
          {
            ...one,
            actors: [],
            spots: ['inn', 'sofa', 'tip'].map((script, x) => ({
              ...(one.spots[0] as (typeof one.spots)[number]), id: script, script, x, y: 1, when: [],
            })),
          },
        ]),
      ),
    });
    const visit = (scripts: readonly string[], changes: Partial<Hero> = {}): readonly FeatId[] => {
      const { maxHp, maxMp } = powerOf(world, hero(world, 'rowan'));
      const party = [hero(world, 'rowan', 1, { hp: maxHp, mp: maxMp, ...changes })];
      const game = new Watched(makeState(world, { party, gold: 100 }), world);
      for (const script of scripts) {
        const x = ['inn', 'sofa', 'tip'].indexOf(script);
        game.state = { ...game.state, position: { mapId: 'field', x, y: 0, facing: 'down' } };
        game.do({ type: 'interact' });
        for (let line = 0; line < 9 && game.state.script !== null; line += 1) {
          game.do({ type: 'continue' });
        }
        expect(game.state.script).toBeNull();
      }
      return game.feats;
    };

    it('is an award when nobody needs it and somebody pays', () => {
      expect(visit(['inn'])).toEqual(['wide-awake']);
    });

    it('is none for anybody who is tired', () => {
      expect(visit(['inn'], { hp: 1 })).toEqual([]);
      expect(visit(['inn'], { mp: 0 })).toEqual([]);
    });

    it('is none when it is free, whatever was paid for before', () => {
      expect(visit(['tip', 'sofa'])).toEqual([]);
    });
  });

  it('sees a potion that nobody needed', () => {
    const { maxHp } = powerOf(content, hero(content, 'rowan'));
    const use = (hp: number): readonly FeatId[] =>
      new Watched(makeState(content, { bag: { 'minor-potion': 1 }, party: [hero(content, 'rowan', 1, { hp })] }))
        .do({ type: 'useItem', itemId: 'minor-potion', target: 0 }).feats;
    expect(use(maxHp)).toEqual(['needless-potion']);
    expect(use(1)).toEqual([]);
    // A spell comes out of nobody's bag.
    const state = makeState(content, { party: [hero(content, 'rowan', 1, { hp: maxHp, xp: xpForLevel(1) })] });
    expect(new Watched(state).do({ type: 'useSkill', user: 0, skillId: 'mend', target: 0 }).feats).toEqual([]);
  });
});
