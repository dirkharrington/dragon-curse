import { stepsAhead } from '../script/ahead';
import type { Instruction } from '../script/instructions';
import { meets } from '../state/conditions';
import { lookup } from '../state/lookup';
import type { Content, GameState } from '../state/state';
import type { Point } from './direction';
import { isOpenGround, visibleActors } from './explore';
import type { WorldMap } from './map';
import { isSeen } from './sight';

/** Part of the world, with everything in it. Every map belongs to exactly one. */
export interface Region {
  readonly name: string;
  /** What it is like there, for the map. */
  readonly about: string;
  /** The maps that the list of places shows, in the order of the story. */
  readonly places: readonly string[];
  /** Houses, and maps that are only another side of a place in the list. It leaves them out. */
  readonly inside: readonly string[];
  /** What nobody should learn from a map: these places, and the ways to them. */
  readonly secret: readonly string[];
}

/** What the party can get somewhere, from what it needs most to what it needs least. */
export const OFFERS = ['shrine', 'inn', 'anvil', 'shop'] as const;

/** Something that the party can get somewhere. */
export type Offer = (typeof OFFERS)[number];

/** Something that is marked on the map. Its place is the middle of its squares. */
export interface Mark extends Point {
  readonly id: string;
  /** What there is, or for a way into a house, what there is behind the door. */
  readonly offers: readonly Offer[];
  /** The shop, if there is one right here. */
  readonly shopId?: string;
  /** Where a way leads, or null while nobody has been there. Whatever is not a way leads nowhere. */
  readonly to?: string | null;
}

const isNextTo = (a: Point, b: Point): boolean => Math.abs(a.x - b.x) <= 1 && Math.abs(a.y - b.y) <= 1;

/** Squares that belong together, such as those of a wide gate. */
const inGroups = <T extends Point>(points: readonly T[], keyOf: (point: T) => string): readonly (readonly T[])[] => {
  const groups: T[][] = [];
  for (const point of points) {
    const mine = groups.filter((group) =>
      group.some((other) => keyOf(other) === keyOf(point) && isNextTo(other, point)),
    );
    // One square can join what were two groups before.
    const joined = [...mine.flat(), point];
    mine.forEach((group) => groups.splice(groups.indexOf(group), 1));
    groups.push(joined);
  }
  return groups;
};

const middleOf = (points: readonly Point[]): Point => {
  const [xs, ys] = [points.map(({ x }) => x), points.map(({ y }) => y)];
  return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
};

/** The region of a map. */
export function regionOf({ regions }: Content, mapId: string): Region | undefined {
  return regions.find(({ places, inside, secret }) => [places, inside, secret].some((ids) => ids.includes(mapId)));
}

const isSecret = (content: Content, mapId: string): boolean =>
  regionOf(content, mapId)?.secret.includes(mapId) === true;

/** Whether the party has been to a place. */
const isKnown = ({ seen }: GameState, mapId: string): boolean => Object.hasOwn(seen, mapId);

/** Everything on a map that offers something at this point of the story, whether it has been seen or not. */
const offersOn = (content: Content, { flags }: GameState, map: WorldMap): readonly Mark[] => {
  const markOf = (squares: readonly (Point & { readonly id: string; readonly script: string })[]): readonly Mark[] => {
    const [first] = squares;
    if (first === undefined) {
      return [];
    }
    const steps = stepsAhead(lookup(content.scripts, first.script, 'script'), flags);
    const isPerson = map.actors.some(({ id }) => id === first.id);
    const isAhead = (op: Instruction['op']): boolean => steps.some((step) => step.op === op);
    const shop = steps.find((step) => step.op === 'shop');
    const has: Readonly<Record<Offer, boolean>> = {
      shrine: isAhead('shrine') && !isPerson,
      // Whoever wakes up at a person after a defeat has slept there.
      inn: isAhead('shrine') && isPerson,
      anvil: isAhead('forge'),
      shop: shop !== undefined,
    };
    const offers = OFFERS.filter((offer) => has[offer]);
    const mark = { id: first.id, offers, ...middleOf(squares), ...(shop && { shopId: shop.shopId }) };
    return offers.length === 0 ? [] : [mark];
  };
  const things = map.spots.filter(({ on, when }) => on === 'search' && meets(flags, when));
  return [
    ...visibleActors(map, flags).map((actor) => [actor]),
    ...inGroups(things, ({ script }) => script),
  ].flatMap(markOf);
};

const rank = ({ offers }: Mark): number => OFFERS.indexOf(offers[0] as Offer);

/**
 * What is marked on a map: first what the party can get there, then the ways out. Only
 * what has been seen is there, and never a way to a secret.
 */
export function marksOn(content: Content, state: GameState, mapId: string): readonly Mark[] {
  const map = lookup(content.maps, mapId, 'map');
  const { flags, seen } = state;
  const isInSight = (at: Point): boolean => isSeen(map, seen[mapId], at);
  const offers = offersOn(content, state, map).filter(({ x, y }) => isInSight({ x: Math.floor(x), y: Math.floor(y) }));
  const exits = map.exits.filter(
    (exit) =>
      isInSight(exit) &&
      // A gate that is shut is not a way yet.
      isOpenGround(content, map, flags, exit) &&
      (isSecret(content, mapId) || !isSecret(content, exit.to.mapId)),
  );
  const ways = inGroups(exits, ({ to }) => to.mapId).map((squares, index): Mark => {
    const target = (squares[0] as (typeof squares)[number]).to.mapId;
    const isHouse = regionOf(content, target)?.inside.includes(target) === true;
    const behind = isHouse ? offersOn(content, state, lookup(content.maps, target, 'map')) : [];
    const isVisited = isKnown(state, target);
    return {
      id: `way-${index}`,
      offers: isVisited ? OFFERS.filter((offer) => behind.some((mark) => mark.offers.includes(offer))) : [],
      ...middleOf(squares),
      to: isVisited ? target : null,
    };
  });
  const byUse = offers.toSorted((a, b) => rank(a) - rank(b));
  return [...byUse, ...ways];
}

/** The places of a region that the party knows. Secret ones are not among them. */
export function knownPlaces(state: GameState, { places }: Region): readonly string[] {
  return places.filter((mapId) => isKnown(state, mapId));
}
