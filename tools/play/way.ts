import type { Content, GameState } from '../../src/core/state/state';
import { meets, type Flags } from '../../src/core/state/conditions';
import { lookup } from '../../src/core/state/lookup';
import { DIRECTIONS, stepFrom, type Direction, type Point } from '../../src/core/world/direction';
import { canEnter, personInFront, visibleActors } from '../../src/core/world/explore';
import { isInside, type WorldMap } from '../../src/core/world/map';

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

/** Where something leads that happens when somebody steps on it, or null if it leads nowhere else. */
function carriedFrom({ scripts }: Content, map: WorldMap, flags: Flags, at: Point): Place | null {
  const spot = map.spots.find((one) => one.on === 'touch' && same(one, at) && meets(flags, one.when));
  const script = spot === undefined ? [] : lookup(scripts, spot.script, 'script');
  const line = script.findIndex(({ op }) => op === 'warp');
  // It only counts when nothing that comes before can lead past it.
  const isSure = script.slice(0, line).every((one) => !('target' in one) || one.target <= line);
  const warp = script[line];
  return warp?.op === 'warp' && isSure && warp.to.mapId !== map.id ? warp.to : null;
}

/** The free squares of each map, kept for as long as the story stands still. */
const kept = new WeakMap<Flags, Map<WorldMap, readonly boolean[]>>();

/** Which squares of a map can be entered, row by row. */
function openSquares(content: Content, map: WorldMap, flags: Flags): readonly boolean[] {
  const known = kept.get(flags) ?? new Map<WorldMap, readonly boolean[]>();
  kept.set(flags, known);
  const squares =
    known.get(map) ??
    Array.from({ length: map.width * map.height }, (_none, index) =>
      canEnter(content, map, flags, { x: index % map.width, y: Math.floor(index / map.width) }),
    );
  known.set(map, squares);
  return squares;
}

/** Where a step leads, through a door if there is one, or null if it is blocked. */
function stepInto(content: Content, state: GameState, from: Place, direction: Direction): Place | null {
  const map = lookup(content.maps, from.mapId, 'map');
  const to = stepFrom(from, direction);
  if (!isInside(map, to) || !openSquares(content, map, state.flags)[to.y * map.width + to.x]) {
    return null;
  }
  const exit = map.exits.find((one) => same(one, to));
  return (
    exit?.to ?? carriedFrom(content, map, state.flags, to) ?? { mapId: from.mapId, x: to.x, y: to.y }
  );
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

/** The shortest way to one of several people or things, or null if there is none to any of them. */
export function nearestErrand(content: Content, state: GameState, ids: readonly string[]): Errand | null {
  const wanted = new Set(ids);
  const targets = Object.values(content.maps).flatMap((map) =>
    [...map.spots.filter(({ when }) => meets(state.flags, when)), ...visibleActors(map, state.flags)]
      .filter(({ id }) => wanted.has(id))
      .map((target) => ({ target, mapId: map.id })),
  );
  let facing: Direction | null = null;
  const canUseFrom = (place: Place): boolean =>
    targets.some(({ target, mapId }) => {
      // A counter may lie in between, but nothing is used from further away.
      if (mapId !== place.mapId || Math.abs(target.x - place.x) + Math.abs(target.y - place.y) > 2) {
        return false;
      }
      if ('on' in target && target.on === 'touch') {
        return same(place, target);
      }
      facing =
        DIRECTIONS.find((direction) =>
          'on' in target
            ? same(stepFrom(place, direction), target)
            : personInFront(content, { ...state, position: { ...place, facing: direction } }) === target,
        ) ?? null;
      return facing !== null;
    });
  const way = findWay(content, state, canUseFrom);
  return way === null ? null : { way, facing };
}

/** The way to a person, to something that can be searched, or onto a square that starts something. */
export function errandFor(content: Content, state: GameState, id: string): Errand {
  const errand = nearestErrand(content, state, [id]);
  if (errand === null) {
    throw new Error(`There is no way to "${id}" from ${keyOf(state.position)}`);
  }
  return errand;
}
