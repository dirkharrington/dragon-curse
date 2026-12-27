import { describe, expect, it } from 'vitest';

import { perform } from '../../../src/core/engine';
import {
  canPay,
  gearPlaces,
  isForgeOpen,
  missingFor,
  nextUpgrade,
  pieceAt,
  reforge,
  tempersFor,
  type GearPlace,
} from '../../../src/core/forge/forge';
import { traitsOf, type TemperId } from '../../../src/core/forge/tempers';
import { bonusOf, newPiece, powerOf, powerWith, type GearPiece, type Outfit } from '../../../src/core/party/hero';
import { startScript } from '../../../src/core/script/run';
import { lookup } from '../../../src/core/state/lookup';
import type { GameState } from '../../../src/core/state/state';
import { hero } from '../../helpers/battle';
import { makeContent, makeState } from '../../helpers/world';

const content = makeContent();
const WEAPON: GearPlace = { hero: 0, slot: 'weapon' };
const VEST: GearPlace = { piece: 0 };

const forged = (itemId: string, level: number, temper: TemperId | null = null): GearPiece => ({
  itemId,
  level,
  temper,
});

/** At the anvil, with a hammer in hand and a vest in the armoury. */
const visit = (changes: Partial<GameState> = {}): GameState =>
  startScript(
    content,
    makeState(content, { gold: 100, bag: { scrap: 5, fang: 1 }, armoury: [newPiece('vest')], ...changes }),
    'anvil',
  ).state;

const upgrade = (state: GameState, place: GearPlace) => perform(content, state, { type: 'upgrade', place });
const temper = (state: GameState, place: GearPlace, id: TemperId) =>
  perform(content, state, { type: 'temper', place, temper: id });

/** The state with another piece in the hero's hand. */
const holding = (state: GameState, weapon: GearPiece | null): GameState => ({
  ...state,
  party: state.party.map((one) => ({ ...one, gear: { ...one.gear, weapon } })),
});

describe('an upgrade', () => {
  it('costs gold and materials, and makes the piece better', () => {
    const { state, events } = upgrade(visit(), WEAPON);
    expect(state).toMatchObject({ gold: 90, bag: { scrap: 3, fang: 1 } });
    expect(state.party[0]?.gear.weapon).toEqual(forged('hammer', 1));
    expect(events).toEqual([{ type: 'upgraded', itemId: 'hammer', level: 1 }]);
  });

  it('works on what nobody wears, and leaves everything else alone', () => {
    const before = visit({ armoury: [newPiece('vest'), newPiece('sword')] });
    const { state } = upgrade(before, { piece: 1 });
    expect(state.armoury).toEqual([newPiece('vest'), forged('sword', 1)]);
    expect(state.party).toEqual(before.party);
  });

  it('leaves the same piece of somebody else alone', () => {
    const two = visit({ party: [hero(content, 'rowan'), hero(content, 'rowan')] });
    const { state } = upgrade(two, { hero: 1, slot: 'weapon' });
    expect(state.party.map(({ gear }) => gear.weapon?.level)).toEqual([0, 1]);
  });

  it('empties the bag of what is used up', () => {
    expect(upgrade(visit({ bag: { scrap: 2 } }), WEAPON).state.bag).toEqual({});
  });

  it('adds eight in a hundred for each level, but at least two', () => {
    const attack = (itemId: string, level: number) => bonusOf(content.items, forged(itemId, level)).attack;
    expect([0, 1, 2, 5].map((level) => attack('hammer', level))).toEqual([4, 6, 8, 14]);
    const heavy = {
      ...content.items,
      sword: { ...content.items['sword'], bonus: { attack: 50, agility: 10 } } as never,
    };
    expect(bonusOf(heavy, forged('sword', 3))).toEqual({ attack: 62, agility: 16 });
    const slow = { ...heavy, sword: { ...content.items['sword'], bonus: { attack: 50, agility: -3 } } as never };
    expect(bonusOf(slow, forged('sword', 3))).toEqual({ attack: 62, agility: -3 });
    const strong = hero(content, 'rowan');
    const better = { ...strong, gear: { ...strong.gear, weapon: forged('hammer', 2) } };
    expect(powerOf(content, better).attack).toBe(powerOf(content, strong).attack + 4);
  });

  it('ends at the last level of the book', () => {
    const best = holding(visit({ gold: 999 }), forged('hammer', 5));
    expect(nextUpgrade(content, forged('hammer', 5))).toBeNull();
    expect(nextUpgrade(content, forged('hammer', 4))).toEqual({ gold: 50, materials: {} });
    expect(upgrade(best, WEAPON)).toEqual({ state: best, events: [] });
  });

  it.each<[string, GameState, GearPlace]>([
    ['without enough gold', visit({ gold: 9 }), WEAPON],
    ['without enough materials', visit({ bag: { scrap: 1 } }), WEAPON],
    ['of a piece that is not there', visit(), { piece: 7 }],
    ['of an empty place', visit(), { hero: 0, slot: 'shield' }],
    ['of a hero who is not there', visit(), { hero: 3, slot: 'weapon' }],
    ['away from a forge', { ...visit(), script: null }, WEAPON],
    ['while people talk', startScript(content, visit(), 'opening').state, WEAPON],
    ['in the middle of a battle', { ...visit(), battle: {} as never }, WEAPON],
  ])('is impossible %s', (_what, state, place) => {
    expect(upgrade(state, place)).toEqual({ state, events: [] });
  });
});

describe('the price', () => {
  it('names only what is missing', () => {
    const state = visit({ gold: 3, bag: { scrap: 1, fang: 1 } });
    const price = { gold: 10, materials: { scrap: 4, fang: 1 } };
    expect(missingFor(state, price)).toEqual({ gold: 7, materials: { scrap: 3 } });
    expect(canPay(state, price)).toBe(false);
    expect(canPay({ ...state, gold: 10 }, price)).toBe(false);
    expect(canPay({ ...state, gold: 10, bag: { scrap: 4, fang: 1 } }, price)).toBe(true);
    expect(missingFor({ ...state, gold: 50 }, price).gold).toBe(0);
  });
});

describe('a temper', () => {
  const ready = holding(visit(), forged('hammer', 3));

  it('is put into a piece from +3 on', () => {
    const { state, events } = temper(ready, WEAPON, 'keen');
    expect(state).toMatchObject({ gold: 95, bag: { scrap: 5 } });
    expect(state.party[0]?.gear.weapon).toEqual(forged('hammer', 3, 'keen'));
    expect(events).toEqual([{ type: 'tempered', itemId: 'hammer', temper: 'keen' }]);
    // Another one takes its place.
    expect(temper(state, WEAPON, 'ember').state.party[0]?.gear.weapon?.temper).toBe('ember');
  });

  it('may need a recipe that has to be found first', () => {
    const vest = forged('vest', 3);
    const state = visit({ armoury: [vest] });
    expect(tempersFor(content, state, vest)).toEqual([]);
    expect(temper(state, VEST, 'steadfast').events).toEqual([]);
    const wise = visit({ armoury: [vest], flags: { recipe: true } });
    expect(tempersFor(content, wise, vest).map(({ id }) => id)).toEqual(['steadfast']);
    expect(temper(wise, VEST, 'steadfast').state.armoury[0]?.temper).toBe('steadfast');
    expect(tempersFor(content, wise, forged('sword', 3)).map(({ id }) => id)).toEqual(['keen', 'ember']);
  });

  it.each<[string, GameState, GearPlace, TemperId]>([
    ['into a piece that is not good enough', holding(visit(), forged('hammer', 2)), WEAPON, 'ember'],
    ['twice', holding(visit(), forged('hammer', 3, 'ember')), WEAPON, 'ember'],
    ['that does not go with the piece', visit({ armoury: [forged('vest', 3)] }), VEST, 'keen'],
    ['that nobody can pay', { ...ready, gold: 4 }, WEAPON, 'ember'],
    ['into nothing', ready, { piece: 9 }, 'ember'],
    ['away from a forge', { ...ready, script: null }, WEAPON, 'ember'],
  ])('cannot be put %s', (_what, state, place, id) => {
    expect(temper(state, place, id)).toEqual({ state, events: [] });
  });
});

describe('what gear does apart from its numbers', () => {
  const outfit = (changes: Partial<Outfit>): Outfit => ({
    weapon: null,
    armour: null,
    shield: null,
    charm: null,
    ...changes,
  });

  it('is nothing special without a temper', () => {
    const plain = {
      ...{ critical: 1 / 32, element: null, ward: 1, guard: 0.5, thorns: 0, tide: 0 },
      ...{ echo: 0, hearth: 0, reaches: false, pierces: false },
      ...{ mirage: 0, wellspring: 0, opens: false, endures: false, sheds: 0, spring: 0, finishes: false },
    };
    expect(traitsOf(content.items, outfit({}))).toEqual(plain);
    expect(traitsOf(content.items, outfit({ weapon: forged('sword', 4), armour: forged('vest', 4) }))).toEqual(plain);
    const best = forged('vest', 5);
    expect(traitsOf(content.items, { weapon: forged('sword', 5), armour: best, shield: best, charm: best })).toEqual({
      ...plain,
      ...{ opens: true, endures: true, sheds: 0.5, spring: 0.04 },
    });
    expect(traitsOf(content.items, outfit({ weapon: forged('sword', 5) }))).toEqual({ ...plain, opens: true });
  });

  it('comes from the temper', () => {
    expect(traitsOf(content.items, outfit({ weapon: forged('sword', 3, 'keen') })).critical).toBe(1 / 8);
    expect(traitsOf(content.items, outfit({ weapon: forged('sword', 3, 'ember') })).element).toBe('fire');
    expect(traitsOf(content.items, outfit({ weapon: forged('sword', 3, 'frost') })).element).toBe('frost');
    expect(traitsOf(content.items, outfit({ weapon: forged('sword', 3, 'storm') })).element).toBe('storm');
    for (const slot of ['armour', 'shield', 'charm'] as const) {
      expect(traitsOf(content.items, outfit({ [slot]: forged('vest', 3, 'ward') })).ward).toBe(0.75);
      expect(traitsOf(content.items, outfit({ [slot]: forged('vest', 3, 'steadfast') })).guard).toBe(0.3);
      expect(traitsOf(content.items, outfit({ [slot]: forged('vest', 3, 'thorn') })).thorns).toBe(0.25);
    }
    expect(traitsOf(content.items, outfit({ weapon: forged('sword', 3, 'tide') })).tide).toBe(0.125);
    expect(traitsOf(content.items, outfit({ weapon: forged('sword', 3, 'wellspring') })).wellspring).toBe(3);
    expect(traitsOf(content.items, outfit({ charm: forged('vest', 3, 'mirage') })).mirage).toBe(0.1);
    expect(traitsOf(content.items, outfit({ weapon: forged('sword', 3, 'echo') })).echo).toBe(1 / 6);
    expect(traitsOf(content.items, outfit({ charm: forged('vest', 3, 'hearth') })).hearth).toBe(0.04);
  });
});

describe('gear', () => {
  it('makes everybody as strong as they are, whoever wore it last', () => {
    const rowan = hero(content, 'rowan');
    const { id, xp, gear } = rowan;
    const plan = lookup(content.heroes, id, 'hero');
    const base = { ...plan.base, strength: plan.base.strength + 7 };
    const twins = { ...content, heroes: { ...content.heroes, twin: { ...plan, id: 'twin', base } } };
    const others = { ...content, heroes: { ...content.heroes, [id]: { ...plan, base } } };
    const first = powerOf(content, rowan);
    // It is worked out only once, for as long as nothing changes.
    expect(powerOf(content, { ...rowan, hp: 1 })).toBe(first);

    const grown = powerOf(content, { ...rowan, xp: xp + 100_000 });
    expect(grown).toEqual(powerWith(content, id, xp + 100_000, gear));
    expect(grown.attack).toBeGreaterThan(first.attack);
    expect(powerOf(content, rowan)).toEqual(first);
    expect(powerOf(others, rowan).attack).toBe(first.attack + 7);
    expect(powerOf(twins, rowan)).toEqual(first);
    expect(powerOf(twins, { ...rowan, id: 'twin' }).attack).toBe(first.attack + 7);
  });

  it('is listed with what is worn first', () => {
    const state = visit({ armoury: [newPiece('vest'), newPiece('sword')] });
    expect(gearPlaces(state)).toEqual([WEAPON, { piece: 0 }, { piece: 1 }]);
    expect(pieceAt(state, WEAPON)?.itemId).toBe('hammer');
    expect(pieceAt(state, { piece: 1 })?.itemId).toBe('sword');
  });

  it('keeps its level and its temper when it is reforged', () => {
    const worn = holding(visit(), forged('hammer', 3, 'keen'));
    const mended = reforge(worn, 'hammer', 'sword');
    expect(mended.piece).toEqual(forged('sword', 3, 'keen'));
    expect(mended.state.party[0]?.gear.weapon).toEqual(mended.piece);
    const stored = visit({ armoury: [newPiece('vest'), forged('bow', 2)] });
    expect(reforge(stored, 'bow', 'sword').state.armoury).toEqual([newPiece('vest'), forged('sword', 2)]);
    const made = reforge(stored, 'pan', 'sword');
    expect(made.piece).toEqual(newPiece('sword'));
    expect(made.state.armoury).toEqual([...stored.armoury, newPiece('sword')]);
  });
});

describe('the forge', () => {
  it('is open while the script waits for it', () => {
    const state = makeState(content);
    expect(isForgeOpen(content, state)).toBe(false);
    const { state: open, events } = startScript(content, state, 'anvil');
    expect(isForgeOpen(content, open)).toBe(true);
    expect(events.at(-1)).toEqual({ type: 'forgeOpened' });
    expect(perform(content, open, { type: 'continue' }).events).toEqual([
      { type: 'said', speaker: null, text: 'Come back soon.' },
    ]);
  });
});
