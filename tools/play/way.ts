import { perform } from '../../src/core/engine';
import { isFree, type Content, type GameState } from '../../src/core/state/state';
import type { Instruction } from '../../src/core/script/instructions';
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

/** Where somebody is carried who steps on a square, or null if they stay there or nobody can tell. */
function carriedFrom({ scripts }: Content, map: WorldMap, flags: Flags, at: Point): Place | null {
  const spot = map.spots.find((one) => one.on === 'touch' && same(one, at) && meets(flags, one.when));
  const script = spot === undefined ? [] : lookup(scripts, spot.script, 'script');
  for (let line = 0; line < script.length; line += 1) {
    const step = script[line] as Instruction;
    if (step.op === 'warp') {
      return step.to;
    }
    if (step.op === 'jump' || (step.op === 'unless' && !meets(flags, step.when))) {
      // The loop itself goes on to the next line.
      line = step.target - 1;
    } else if (step.op !== 'unless' && 'target' in step) {
      return null;
    }
  }
  return null;
}

/** Where a step onto each square of a map leads, row by row. Null where nobody can go. */
type Landings = readonly (Place | null)[];

/** What is known about a map: the flags that open and close ways on it, and its landings so far. */
interface Survey {
  readonly flags: readonly string[];
  readonly landings: Map<string, Landings>;
}

const surveys = new WeakMap<Content, Map<WorldMap, Survey>>();

/** Every flag that decides who or what stands on a map, or where a step onto it leads. */
const flagsThatMatter = ({ scripts }: Content, map: WorldMap): readonly string[] => {
  const steps = map.spots
    .filter(({ on }) => on === 'touch')
    .flatMap(({ script }) => lookup(scripts, script, 'script'));
  const conditions = [
    ...[...map.props, ...map.actors, ...map.spots].flatMap(({ when }) => when),
    ...steps.flatMap((step) => (step.op === 'unless' ? step.when : [])),
  ];
  return [...new Set(conditions.map(({ flag }) => flag))];
};

function surveyOf(content: Content, map: WorldMap): Survey {
  const known = surveys.get(content) ?? new Map<WorldMap, Survey>();
  surveys.set(content, known);
  const survey = known.get(map) ?? { flags: flagsThatMatter(content, map), landings: new Map() };
  known.set(map, survey);
  return survey;
}

const landOn = (content: Content, map: WorldMap, flags: Flags, at: Point): Place | null =>
  canEnter(content, map, flags, at)
    ? (map.exits.find((one) => same(one, at))?.to ??
      carriedFrom(content, map, flags, at) ?? { mapId: map.id, x: at.x, y: at.y })
    : null;

/** Works out the landings of a map only once for all times at which they are the same. */
function landingsOn(content: Content, map: WorldMap, flags: Flags): Landings {
  const survey = surveyOf(content, map);
  const key = survey.flags.filter((flag) => flags[flag]).join();
  const landings =
    survey.landings.get(key) ??
    Array.from({ length: map.width * map.height }, (_none, index) =>
      landOn(content, map, flags, { x: index % map.width, y: Math.floor(index / map.width) }),
    );
  survey.landings.set(key, landings);
  return landings;
}

/** Where a step leads, through a door if there is one, or null if it is blocked. */
function stepInto(content: Content, { flags }: GameState, from: Place, direction: Direction): Place | null {
  const map = lookup(content.maps, from.mapId, 'map');
  const to = stepFrom(from, direction);
  return isInside(map, to) ? (landingsOn(content, map, flags)[to.y * map.width + to.x] as Place | null) : null;
}

interface Step {
  readonly from: Place;
  readonly direction: Direction;
}

/** Everywhere somebody can go from one place, the nearest first, as far as anybody has looked. */
interface Search {
  readonly content: Content;
  readonly start: string;
  /** Every place found so far, with the step that led there. */
  readonly before: Map<string, Step | null>;
  readonly found: Place[];
  /** How many of them have been looked around from. */
  done: number;
}

/** The last search, so that somebody who looks for several things from one place looks only once. */
const searches = new WeakMap<Flags, Search>();

function searchFrom(content: Content, { flags, position }: GameState): Search {
  const start = keyOf(position);
  const last = searches.get(flags);
  if (last?.content === content && last.start === start) {
    return last;
  }
  const search = { content, start, before: new Map([[start, null]]), found: [position], done: 0 };
  searches.set(flags, search);
  return search;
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
  const search = searchFrom(content, state);
  const { before, found } = search;
  for (const [index, here] of found.entries()) {
    if (isGoal(here)) {
      return trace(before, here);
    }
    if (index < search.done) {
      continue;
    }
    for (const direction of DIRECTIONS) {
      const next = stepInto(content, state, here, direction);
      const key = next === null ? '' : keyOf(next);
      if (next !== null && !before.has(key)) {
        before.set(key, { from: here, direction });
        // The loop goes on with whatever is added here.
        found.push(next);
      }
    }
    search.done = index + 1;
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
  /** The last step, onto something that happens by itself. */
  let onto: readonly Direction[] = [];
  const canUseFrom = (place: Place): boolean =>
    targets.some(({ target, mapId }) => {
      // A counter may lie in between, but nothing is used from further away.
      if (mapId !== place.mapId || Math.abs(target.x - place.x) + Math.abs(target.y - place.y) > 2) {
        return false;
      }
      if ('on' in target && target.on === 'touch') {
        // Nobody can stay there if it carries them off, so the way there ends one step before.
        onto = DIRECTIONS.filter(
          (direction) =>
            same(stepFrom(place, direction), target) &&
            stepInto(content, state, place, direction) !== null,
        );
        return onto.length > 0;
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
  return way === null ? null : { way: [...way, ...onto], facing };
}

/** The way to a person, to something that can be searched, or onto a square that starts something. */
export function errandFor(content: Content, state: GameState, id: string): Errand {
  const errand = nearestErrand(content, state, [id]);
  if (errand === null) {
    throw new Error(`There is no way to "${id}" from ${keyOf(state.position)}`);
  }
  return errand;
}

/** Whether something opens ways again and again: it turns a flag on and off, or carries people elsewhere. */
function isSwitch(script: readonly Instruction[]): boolean {
  const turns = (to: boolean): readonly string[] =>
    script.flatMap((line) => (line.op === 'set' && line.isSet === to ? [line.flag] : []));
  return (
    !script.some(({ op }) => op === 'battle') &&
    (script.some(({ op }) => op === 'warp') || turns(true).some((flag) => turns(false).includes(flag)))
  );
}

/** How things stand after an errand has been done, with the first answer to every question. */
function afterwards(content: Content, state: GameState, { way, facing }: Errand): GameState {
  const place = way.reduce<Place>(
    (from, direction) => stepInto(content, state, from, direction) as Place,
    state.position,
  );
  const position = { ...place, facing: facing as Direction };
  let next = perform(content, { ...state, position }, { type: 'interact' }).state;
  while (!isFree(next)) {
    const { scriptId, line } = next.script as NonNullable<GameState['script']>;
    const isAsked = lookup(content.scripts, scriptId, 'script')[line]?.op === 'ask';
    next = perform(content, next, isAsked ? { type: 'choose', option: 0 } : { type: 'continue' }).state;
  }
  return next;
}

/**
 * What to use first when there is no way to somewhere: the chain, the lever or the
 * ship after which there is one, over as many of them as it takes. Null if none helps.
 */
export function switchTowards(
  content: Content,
  state: GameState,
  isOpen: (state: GameState) => boolean,
): Errand | null {
  const ids = Object.values(content.maps).flatMap(({ spots }) =>
    spots
      .filter(({ on, script }) => on === 'search' && isSwitch(lookup(content.scripts, script, 'script')))
      .map(({ id }) => id),
  );
  const seen = new Set<string>();
  const open: { readonly state: GameState; readonly first: Errand | null }[] = [{ state, first: null }];
  for (const here of open) {
    for (const id of ids) {
      const errand = nearestErrand(content, here.state, [id]);
      if (errand === null) {
        continue;
      }
      const next = afterwards(content, here.state, errand);
      const key = `${id} ${JSON.stringify(next.flags)}`;
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      const first = here.first ?? errand;
      if (isOpen(next)) {
        return first;
      }
      // The loop goes on with whatever is added here.
      open.push({ state: next, first });
    }
  }
  return null;
}
