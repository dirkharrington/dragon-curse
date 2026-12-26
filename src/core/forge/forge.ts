import { countOf, type Bag } from '../items/bag';
import { GEAR_SLOTS, gearOf, newPiece, type GearPiece, type GearSlot } from '../party/hero';
import type { Outcome } from '../state/events';
import type { Content, GameState } from '../state/state';
import { waitsFor } from '../script/waiting';
import { MARKED_FROM, type TemperId } from './tempers';

/** What some work at the forge costs. */
export interface Price {
  readonly gold: number;
  /** How many of each material, by item. */
  readonly materials: Readonly<Record<string, number>>;
}

/** One way to temper a piece. */
export interface TemperPlan {
  readonly id: TemperId;
  readonly name: string;
  readonly description: string;
  /** What can be tempered like this. */
  readonly slots: readonly GearSlot[];
  readonly price: Price;
  /** The story flag that comes with the recipe, or null when every smith knows it. */
  readonly recipe: string | null;
}

/** What the mark of the smith on a finished piece does. */
export interface Mark {
  readonly name: string;
  readonly description: string;
}

/** What can be done at a forge. */
export interface ForgeBook {
  /** What every level costs, from +1. */
  readonly upgrades: readonly Price[];
  readonly tempers: readonly TemperPlan[];
  /** What a piece does once it cannot get any better, by the place where it is worn. */
  readonly marks: Readonly<Record<GearSlot, Mark>>;
}

/** The level from which a piece can be tempered. */
export const TEMPER_FROM = 3;

/** Whether the smith has put a mark on a piece. */
export function isMarked({ level }: GearPiece): boolean {
  return level >= MARKED_FROM;
}

/** Where a piece of gear is: on a hero, or in the armoury. */
export type GearPlace =
  | { readonly hero: number; readonly slot: GearSlot }
  | { readonly piece: number };

/** The places of all gear the party owns: first what is worn, then the rest. */
export function gearPlaces({ party, armoury }: GameState): readonly GearPlace[] {
  return [
    ...party.flatMap(({ gear }, hero) =>
      GEAR_SLOTS.filter((slot) => gear[slot] !== null).map((slot) => ({ hero, slot })),
    ),
    ...armoury.map((_one, piece) => ({ piece })),
  ];
}

/** The piece in a place, or null if there is none. */
export function pieceAt({ party, armoury }: GameState, place: GearPlace): GearPiece | null {
  return ('piece' in place ? armoury[place.piece] : party[place.hero]?.gear[place.slot]) ?? null;
}

const withPiece = (state: GameState, place: GearPlace, piece: GearPiece): GameState =>
  'piece' in place
    ? { ...state, armoury: state.armoury.map((one, index) => (index === place.piece ? piece : one)) }
    : {
        ...state,
        party: state.party.map((hero, index) =>
          index === place.hero ? { ...hero, gear: { ...hero.gear, [place.slot]: piece } } : hero,
        ),
      };

/** Whether a script has led the party to a forge. */
export function isForgeOpen(content: Content, state: GameState): boolean {
  return waitsFor(content, state, 'forge');
}

/** What the next level of a piece costs, or null when it is as good as it gets. */
export function nextUpgrade({ forge }: Content, { level }: GearPiece): Price | null {
  return forge.upgrades[level] ?? null;
}

/** The ways to temper a piece that the party knows, whether or not it can pay for them. */
export function tempersFor(
  { forge, items }: Content,
  { flags }: GameState,
  piece: GearPiece,
): readonly TemperPlan[] {
  const { slot } = gearOf(items, piece);
  return forge.tempers.filter(
    ({ slots, recipe }) => slots.includes(slot) && (recipe === null || flags[recipe] === true),
  );
}

/** What the party is short of. Nothing is missing when the gold is 0 and there are no materials. */
export function missingFor({ bag, gold }: GameState, price: Price): Price {
  return {
    gold: Math.max(0, price.gold - gold),
    materials: Object.fromEntries(
      Object.entries(price.materials)
        .map(([itemId, count]): [string, number] => [itemId, count - countOf(bag, itemId)])
        .filter(([, count]) => count > 0),
    ),
  };
}

/** Whether the party can pay a price. */
export function canPay(state: GameState, price: Price): boolean {
  const { gold, materials } = missingFor(state, price);
  return gold === 0 && Object.keys(materials).length === 0;
}

const pay = (state: GameState, { gold, materials }: Price): GameState => ({
  ...state,
  gold: state.gold - gold,
  bag: Object.entries(materials).reduce<Bag>((bag, [itemId, count]) => {
    const { [itemId]: had, ...rest } = bag;
    const left = (had as number) - count;
    return left === 0 ? rest : { ...rest, [itemId]: left };
  }, state.bag),
});

const nothing = (state: GameState): Outcome => ({ state, events: [] });

/** Makes a piece one level better. It never fails, and nothing happens if the price is not met. */
export function upgrade(content: Content, state: GameState, place: GearPlace): Outcome {
  const piece = pieceAt(state, place);
  const price = piece === null ? null : nextUpgrade(content, piece);
  if (!isForgeOpen(content, state) || piece === null || price === null || !canPay(state, price)) {
    return nothing(state);
  }
  const better = { ...piece, level: piece.level + 1 };
  return {
    state: withPiece(pay(state, price), place, better),
    events: [{ type: 'upgraded', itemId: better.itemId, level: better.level }],
  };
}

/** Tempers a piece. Whatever it was tempered with before is lost. */
export function temper(
  content: Content,
  state: GameState,
  place: GearPlace,
  temperId: TemperId,
): Outcome {
  const piece = pieceAt(state, place);
  if (!isForgeOpen(content, state) || piece === null || piece.level < TEMPER_FROM) {
    return nothing(state);
  }
  const plan = tempersFor(content, state, piece).find(({ id }) => id === temperId);
  if (plan === undefined || piece.temper === temperId || !canPay(state, plan.price)) {
    return nothing(state);
  }
  return {
    state: withPiece(pay(state, plan.price), place, { ...piece, temper: temperId }),
    events: [{ type: 'tempered', itemId: piece.itemId, temper: temperId }],
  };
}

/**
 * Turns one piece into another that keeps its level and its temper. If the party
 * does not have it, the new piece goes into the armoury.
 */
export function reforge(
  state: GameState,
  from: string,
  to: string,
): { readonly state: GameState; readonly piece: GearPiece } {
  const place = gearPlaces(state).find((one) => pieceAt(state, one)?.itemId === from);
  if (place === undefined) {
    const piece = newPiece(to);
    return { state: { ...state, armoury: [...state.armoury, piece] }, piece };
  }
  const piece = { ...(pieceAt(state, place) as GearPiece), itemId: to };
  return { state: withPiece(state, place, piece), piece };
}
