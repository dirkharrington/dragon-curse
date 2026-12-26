import type { Content, GameState } from '../../src/core/state/state';
import { meets } from '../../src/core/state/conditions';
import { lookup } from '../../src/core/state/lookup';
import { DIRECTIONS, stepFrom, type Direction, type Point } from '../../src/core/world/direction';
import { canEnter, personInFront, visibleActors } from '../../src/core/world/explore';

/** A square on one of the maps. */
export interface Place extends Point {
  readonly mapId: string;
}

/** How to get to something, and which way to look before pressing the button. */
export interface Errand {
  readonly way: readonly Direction[];
  /** Null when it happens by itself on arrival. */
  readonly facing: Direction | null;
}

const same = (a: Point, b: Point): boolean => a.x === b.x && a.y === b.y;
const keyOf = ({ mapId, x, y }: Place): string => `${mapId} ${x},${y}`;

/** Where a step leads, through a door if there is one, or null if it is blocked. */
function stepInto(content: Content, state: GameState, from: Place, direction: Direction): Place | null {
  const map = lookup(content.maps, from.mapId, 'map');
  const to = stepFrom(from, direction);
  if (!canEnter(content, map, state.flags, to)) {
    return null;
  }
  const exit = map.exits.find((one) => same(one, to));
  return exit === undefined ? { mapId: from.mapId, x: to.x, y: to.y } : exit.to;
}

interface Step {
  readonly from: Place;
  readonly direction: Direction;
}

/** The steps that led to a place, from the first to the last. */
function trace(before: ReadonlyMap<string, Step | null>, goal: Place): readonly Direction[] {
  const way: Direction[] = [];
  for (let step = before.get(keyOf(goal)); step; step = before.get(keyOf(step.from))) {
    way.unshift(step.direction);
  }
  return way;
}

/** The shortest way to a place, over as many maps as it takes. Null if there is none. */
export function findWay(
  content: Content,
  state: GameState,
  isGoal: (place: Place) => boolean,
): readonly Direction[] | null {
  const { position } = state;
  const before = new Map<string, Step | null>([[keyOf(position), null]]);
  const open: Place[] = [position];
  for (const here of open) {
    if (isGoal(here)) {
      return trace(before, here);
    }
    for (const direction of DIRECTIONS) {
      const next = stepInto(content, state, here, direction);
      if (next !== null && !before.has(keyOf(next))) {
        before.set(keyOf(next), { from: here, direction });
        // The loop goes on with whatever is added here.
        open.push(next);
      }
    }
  }
  return null;
}

/** The way to somebody or something, or null if it is not there or cannot be reached. */
function seekErrand(content: Content, state: GameState, id: string): Errand | null {
  const targets = Object.values(content.maps).flatMap((map) => [
    ...map.spots.filter((spot) => spot.id === id && meets(state.flags, spot.when)),
    ...visibleActors(map, state.flags).filter((actor) => actor.id === id),
  ].map((target) => ({ ...target, mapId: map.id })));
  const [target] = targets;
  let facing: Direction | null = null;
  const canUseFrom = (place: Place): boolean => {
    // A counter may lie in between, but nothing is used from further away.
    if (target?.mapId !== place.mapId || Math.abs(target.x - place.x) + Math.abs(target.y - place.y) > 2) {
      return false;
    }
    if ('on' in target && target.on === 'touch') {
      return same(place, target);
    }
    facing =
      DIRECTIONS.find((direction) =>
        'on' in target
          ? same(stepFrom(place, direction), target)
          : personInFront(content, { ...state, position: { ...place, facing: direction } })?.id === id,
      ) ?? null;
    return facing !== null;
  };
  const way = findWay(content, state, canUseFrom);
  return way === null ? null : { way, facing };
}

/** The way to a person, to something that can be searched, or onto a square that starts something. */
export function errandFor(content: Content, state: GameState, id: string): Errand {
  const errand = seekErrand(content, state, id);
  if (errand === null) {
    throw new Error(`There is no way to "${id}" from ${keyOf(state.position)}`);
  }
  return errand;
}

/** The shortest of several errands, or null if none of them is possible. */
export function nearestErrand(content: Content, state: GameState, ids: readonly string[]): Errand | null {
  return ids
    .map((id) => seekErrand(content, state, id))
    .filter((errand): errand is Errand => errand !== null)
    .reduce<Errand | null>((a, b) => (a === null || b.way.length < a.way.length ? b : a), null);
}
