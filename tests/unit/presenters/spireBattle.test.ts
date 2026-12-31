import { describe, expect, it } from 'vitest';

import { ORDER_WORDS, type Enemy, type Formation, type OrderWord } from '../../../src/core/battle/battle';
import type { Skill } from '../../../src/core/battle/effects';
import { startBattle } from '../../../src/core/battle/fight';
import type { TemperId } from '../../../src/core/forge/tempers';
import { newPiece } from '../../../src/core/party/hero';
import type { GameEvent } from '../../../src/core/state/events';
import type { GameState } from '../../../src/core/state/state';
import { BattleModel, type BattleInput } from '../../../src/game/presenters/battle';
import { Session } from '../../../src/game/presenters/session';
import type { Direction } from '../../../src/core/world/direction';
import { hero } from '../../helpers/battle';
import { makeContent, makeState } from '../../helpers/world';

const plain = makeContent();
const [rat, attack, rowan] = [plain.enemies['Rat'], plain.skills['attack'], plain.heroes['rowan']];
if (!rat || !attack || !rowan) throw new Error('the test world is incomplete');

const big = { ...rat, hp: 5000, attack: 1, agility: 1 };
const words = Object.fromEntries(
  ORDER_WORDS.map((word) => [word, { nears: `He looks at ${word}.`, goes: `He takes ${word}.` }]),
) as Record<OrderWord, { nears: string; goes: string }>;
const way = { background: 'cellar', steel: 1, magic: 1, nears: 'Soon.', begins: 'Now.', moves: rat.moves };
const skills: Record<string, Skill> = {
  ...plain.skills,
  attack: { ...attack, name: 'Attack' },
  smash: { ...(plain.skills['smash'] as Skill), name: 'Smash' },
  sting: { ...attack, id: 'sting', name: 'Sting', effects: [{ type: 'afflict', status: 'poison', chance: 1 }] },
  spit: {
    ...attack,
    id: 'spit',
    effects: [
      { type: 'afflict', status: 'poison', chance: 1 },
      { type: 'afflict', status: 'exposed', chance: 1 },
    ],
  },
  borrow: { ...attack, id: 'borrow', effects: [{ type: 'borrow' }] },
  flame: { ...attack, id: 'flame', says: '{name} breathes fire!', effects: [{ type: 'blast', amount: 9, perWisdom: 0, element: 'fire' }] },
};
const world = makeContent({
  skills,
  enemies: {
    ...plain.enemies,
    Copycat: { ...big, id: 'Copycat', name: 'The Copycat', mirrors: 'last' },
    Thief: { ...big, id: 'Thief', name: 'Thief', thief: { every: 2, lasts: 2, words, returns: 'There it is again.' } },
    Smith: { ...big, id: 'Smith', name: 'The Smith', moves: [{ skillId: 'borrow', weight: 1 }] },
    'Old Smith': { ...big, id: 'Old Smith', hp: 1, moves: [{ skillId: 'borrow', weight: 1 }] },
    Viper: { ...big, id: 'Viper', moves: [{ skillId: 'spit', weight: 1 }] },
    Dragon: { ...big, id: 'Dragon', name: 'The Dragon', moves: [{ skillId: 'flame', weight: 1 }] },
    Changer: { ...big, id: 'Changer', phases: { rounds: 1, list: [{ ...way, picture: 'Moth' }, way] } },
    Bird: { ...big, id: 'Bird', phases: { rounds: 9, list: [{ ...way, high: 3 }, way] } },
  } satisfies Record<string, Enemy>,
  heroes: {
    ...plain.heroes,
    rowan: { ...rowan, skills: ['smash', 'breaker', 'sting'].map((skillId) => ({ level: 1, skillId })) },
  },
});

const IDLE: BattleInput = { cursor: null, confirm: false, cancel: false, isHurrying: false };

const start = (formation: Partial<Formation>, changes: Partial<GameState> = {}) => {
  const outcome = startBattle(world, makeState(world, changes), {
    foes: ['Rat'],
    background: 'cellar',
    canFlee: false,
    ...formation,
  });
  const session = new Session(world, outcome.state);
  const model = new BattleModel(session, outcome.events[0] as GameEvent);
  /** Everything that has been read out. */
  const heard: string[] = [];
  const listen = (): string[] => {
    const told: string[] = [];
    for (let turn = 0; turn < 200 && model.menu === null && !model.isWaiting; turn += 1) {
      model.update(50, IDLE, 100);
      heard.push(model.words);
      const line = model.lines.join(' / ');
      if (line !== told.at(-1)) told.push(line);
    }
    return told;
  };
  const go = (...inputs: (Direction | 'ok')[]): void => {
    for (const input of inputs) {
      model.update(16, input === 'ok' ? { ...IDLE, confirm: true } : { ...IDLE, cursor: input }, 100);
    }
  };
  const pick = (id: string): void => {
    const { menu } = model;
    menu?.select(menu.items.findIndex((item) => item.id === id));
    go('ok');
  };
  listen();
  return { model, session, listen, heard, go, pick };
};

const tempered = (temper: TemperId) => {
  const bare = hero(world, 'rowan', 20, { hp: 100, mp: 20 });
  return { ...bare, gear: { ...bare.gear, weapon: { ...newPiece('sword'), temper } } };
};
const strong = [hero(world, 'rowan', 20, { hp: 100, mp: 20 })];

describe('somebody who copies', () => {
  it('is told together with what is copied, and from whom', () => {
    const { listen, pick, go } = start({ foes: ['Copycat'] }, { bag: { 'minor-potion': 1 } });
    const after = (id: string, ...inputs: Parameters<typeof go>) => {
      pick(id);
      go(...inputs);
      return listen().find((line) => line.startsWith('The Copycat does'));
    };
    expect(after('attack', 'ok')).toBe('The Copycat does what Rowan did: Attack.');
    expect(after('skills', 'ok', 'ok')).toBe('The Copycat does what Rowan did: Smash.');
    expect(after('items', 'ok', 'ok')).toBe('The Copycat does what Rowan did: Minor Potion.');
    expect(after('guard')).toBe('The Copycat does what Rowan did, and stands guard.');
  });
});

describe('somebody who takes words', () => {
  it('says which, and it can be seen on him and in the menu', () => {
    const { model, session, listen, heard, pick, go } = start({ foes: ['Thief'] }, { party: strong });
    pick('guard');
    expect(listen().join(' ')).toMatch(/He looks at (attack|skills|items|guard)\./);
    const word = session.state.battle?.words.nears as OrderWord;
    const label = { attack: 'Attack', skills: 'Skills', items: 'Items', guard: 'Defend' }[word];
    expect(model.foes[0]?.ailments).toEqual([`Next: ${label}`]);
    // What stands below him is read out as well, in the words of the menu.
    expect(heard).toContain(`He looks at ${word}. Next: ${label}.`);
    pick('guard');
    expect(listen()).toContain(`He takes ${word}.`);
    expect(model.foes[0]?.ailments).toEqual([`Has: ${label}`]);
    const line = model.menu?.items.find((item) => item.label === label);
    expect(line?.reason).toBe('The word for that is gone, for 2 more rounds.');
    pick(word === 'guard' ? 'attack' : 'guard');
    if (word === 'guard') go('ok');
    listen();
    expect(model.menu?.items.find((item) => item.label === label)?.reason).toBe('The word for that is gone, for one more round.');
  });

  it('can be told from whoever stands next to him', () => {
    const { model, listen, pick } = start({ foes: ['Rat', 'Thief'] }, { party: strong });
    pick('guard');
    listen();
    expect(model.foes.map(({ ailments }) => ailments.length)).toEqual([0, 1]);
  });

  it('gives them back', () => {
    const { model, session, listen, pick, go } = start({ foes: ['Thief'] }, { party: strong });
    const seen: string[] = [];
    for (let round = 0; round < 4; round += 1) {
      const isGone = session.state.battle?.words.gone === 'guard';
      pick(isGone ? 'attack' : 'guard');
      if (isGone) go('ok');
      seen.push(...listen());
    }
    expect(seen).toContain('There it is again.');
    expect(model.foes[0]?.ailments).toEqual([]);
  });

  const without = (gone: OrderWord, foes: readonly string[], party: GameState['party']) => {
    const outcome = startBattle(world, makeState(world, { party, bag: { 'minor-potion': 1 } }), { foes, background: 'cellar', canFlee: false });
    const battle = outcome.state.battle;
    if (battle === null) throw new Error('no battle');
    const state = { ...outcome.state, battle: { ...battle, words: { nears: null, gone, left: 1, last: gone } } };
    const model = new BattleModel(new Session(world, state), outcome.events[0] as GameEvent);
    for (let turn = 0; turn < 50 && model.menu === null; turn += 1) model.update(50, IDLE, 100);
    return model;
  };

  it('stops everybody from attacking at once, and nobody else', () => {
    const pair = [...strong, hero(world, 'wren', 20, { hp: 90 })];
    const greyIn = (gone: OrderWord, foes = ['Rat']) =>
      (without(gone, foes, pair).menu?.items ?? []).flatMap(({ id, reason }) => (reason === undefined ? [] : [id]));
    expect(greyIn('attack')).toEqual(['attack', 'all-attack', 'flee']);
    expect(greyIn('skills')).toEqual(['skills', 'flee']);
    expect(greyIn('items')).toEqual(['items', 'flee']);
    expect(greyIn('guard')).toEqual(['guard', 'flee']);
  });

  it('leaves those who cannot reach an enemy with nothing but a blow in vain', () => {
    const archer = { ...hero(world, 'wren', 20, { hp: 90 }) };
    const pair = [...strong, { ...archer, gear: { ...archer.gear, weapon: newPiece('bow') } }];
    const model = without('guard', ['Bird'], pair);
    model.menu?.select(1);
    expect(model.menu?.selected.id).toBe('all-attack');
    model.update(16, { ...IDLE, confirm: true }, 100);
    const told: string[] = [];
    for (let turn = 0; turn < 60; turn += 1) {
      model.update(50, IDLE, 100);
      told.push(...model.lines);
    }
    expect(told).toContain('Rat is too high up for that.');
  });

  it('is what stops somebody who has just woken up', () => {
    const model = new BattleModel(start({}).session, { type: 'orderFailed', who: { side: 'party', index: 0 }, why: 'word' });
    model.update(1, IDLE, 100);
    expect(model.lines).toEqual(['Rowan knows what to do, but not the word for it.']);
  });
});

describe('somebody who helps', () => {
  const helper = { enemyId: 'Dragon', every: 2, nears: 'It breathes in.' } as const;

  it('is announced, and then named', () => {
    const { listen, pick } = start({ foes: ['Changer'], helper: { ...helper, side: 'party' } }, { party: strong });
    pick('guard');
    expect(listen()).toContain('It breathes in.');
    pick('guard');
    expect(listen().filter((line) => line.startsWith('The Dragon'))).toEqual([
      'The Dragon breathes fire!',
      expect.stringMatching(/^The Dragon breathes fire! \/ Rat takes \d+ damage\.$/),
    ]);
  });

  it('is only a warning on the other side', () => {
    const soundOf = (side: 'party' | 'foes') => {
      const model = new BattleModel(start({}).session, { type: 'helpNears', side, says: 'Soon.' });
      return model.update(1, IDLE, 100);
    };
    expect(soundOf('foes')).toEqual([{ type: 'sound', soundId: 'warning' }]);
    expect(soundOf('party')).toEqual([]);
  });
});

describe('somebody who borrows', () => {
  it('has the name of the temper below, until a blow gets it back', () => {
    const party = [tempered('ember')];
    const { model, listen, pick, go } = start({ foes: ['Smith'] }, { party });
    pick('guard');
    expect(listen().join(' ')).toContain('The Smith borrows a temper from Rowan: Ember.');
    expect(model.foes[0]?.ailments).toEqual(['Has: Ember']);
    pick('attack');
    expect(model.lines).toEqual(['Aim at the Smith?', 'Has: Ember.']);
    go('ok');
    listen();
    pick('skills');
    go('down', 'ok', 'ok');
    expect(listen().join(' ')).toContain('Rowan has it back: Ember.');
  });

  it('is told apart from what is wrong with them', () => {
    const { model, listen, pick, go } = start({ foes: ['Smith'] }, { party: [tempered('ember')] });
    pick('skills');
    go('down', 'down', 'ok', 'ok');
    listen();
    pick('attack');
    expect(model.lines).toEqual(['Aim at the Smith?', 'Poisoned. Has: Ember.']);
    go('ok');
  });

  it('has nothing any more once they have given in', () => {
    const { model, listen, pick, go } = start({ foes: ['Old Smith'] }, { party: [tempered('ember')] });
    pick('guard');
    listen();
    expect(model.foes[0]?.ailments).toEqual(['Has: Ember']);
    pick('attack');
    go('ok');
    expect(listen().join(' ')).toContain('Victory!');
    expect(model.foes[0]?.ailments).toEqual([]);
  });
});

describe('a hero with whom much is wrong', () => {
  it('is described in full to whoever wants to help', () => {
    const { model, listen, pick, go } = start({ foes: ['Viper'] }, { party: strong, bag: { 'minor-potion': 1 } });
    pick('guard');
    listen();
    pick('items');
    go('ok');
    expect(model.lines).toEqual(['For Rowan?', 'Poisoned and exposed.']);
  });
});

describe('what an enemy looks like', () => {
  it('can change with its way of fighting', () => {
    const { model, listen, pick } = start({ foes: ['Changer'] }, { party: strong });
    expect(model.foes[0]?.picture).toBe('Moth');
    pick('guard');
    listen();
    expect(model.foes[0]?.picture).toBe('Changer');
  });

  it('says so when somebody is knocked down', () => {
    const { model, listen, pick, go } = start({ foes: ['Bird'] }, { party: [tempered('storm')] });
    // Lightning counts twice.
    pick('attack');
    go('ok');
    listen();
    const seen: (readonly string[])[] = [];
    pick('attack');
    go('ok');
    for (let turn = 0; turn < 60 && model.menu === null; turn += 1) {
      model.update(50, IDLE, 100);
      seen.push(model.foes[0]?.ailments ?? []);
    }
    expect(seen).toContainEqual(['Stunned']);
    listen();
    expect(model.foes[0]?.ailments).toEqual([]);
  });
});
