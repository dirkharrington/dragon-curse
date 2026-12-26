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

/** A place somebody can get to, and the step that leads there. */
interface Found {
  readonly place: Place;
  /** Null where the search began. */
  readonly step: { readonly from: Found; readonly direction: Direction } | null;
}

/** Everywhere somebody can go from one place, the nearest first, as far as anybody has looked. */
interface Search {
  readonly content: Content;
  readonly flags: Flags;
  readonly start: string;
  readonly found: Found[];
  /** Where in that list each place stands. */
  readonly order: Map<string, number>;
  /** How many of them have been looked around from. */
  done: number;
  /** The landings of each map that has come up. */
  readonly landings: Map<string, Landings>;
}

/** Where a step leads, through a door if there is one, or null if it is blocked. */
function stepInto(search: Pick<Search, 'content' | 'flags' | 'landings'>, from: Place, direction: Direction) {
  const { content, flags, landings } = search;
  const map = lookup(content.maps, from.mapId, 'map');
  const to = stepFrom(from, direction);
  const known = landings.get(map.id) ?? landingsOn(content, map, flags);
  landings.set(map.id, known);
  return isInside(map, to) ? (known[to.y * map.width + to.x] as Place | null) : null;
}

/** The last search, so that somebody who looks for several things from one place looks only once. */
const searches = new WeakMap<Flags, Search>();

function searchFrom(content: Content, { flags, position }: GameState): Search {
  const start = keyOf(position);
  const last = searches.get(flags);
  if (last?.content === content && last.start === start) {
    return last;
  }
  const search: Search = {
    content,
    flags,
    start,
    found: [{ place: position, step: null }],
    order: new Map([[start, 0]]),
    done: 0,
    // The ground is the same from wherever somebody sets out.
    landings: last?.content === content ? last.landings : new Map<string, Landings>(),
  };
  searches.set(flags, search);
  return search;
}

/** Looks around from the next place of a search. Tells whether there was one left. */
function lookFurther(search: Search): boolean {
  const { found, order } = search;
  const from = found[search.done];
  if (from === undefined) {
    return false;
  }
  for (const direction of DIRECTIONS) {
    const place = stepInto(search, from.place, direction);
    const key = place === null ? '' : keyOf(place);
    if (place !== null && !order.has(key)) {
      order.set(key, found.length);
      found.push({ place, step: { from, direction } });
    }
  }
  search.done += 1;
  return true;
}

/** The steps that led to a place, from the first to the last. */
function trace(goal: Found): readonly Direction[] {
  const way: Direction[] = [];
  for (let { step } = goal; step !== null; { step } = step.from) {
    way.push(step.direction);
  }
  return way.reverse();
}

/** The shortest way to a place, over as many maps as it takes. Null if there is none. */
export function findWay(
  content: Content,
  state: GameState,
  isGoal: (place: Place) => boolean,
): readonly Direction[] | null {
  const search = searchFrom(content, state);
  for (let index = 0; index < search.found.length || lookFurther(search); ) {
    const here = search.found[index];
    if (here !== undefined) {
      if (isGoal(here.place)) {
        return trace(here);
      }
      index += 1;
    }
  }
  return null;
}

/** The nearest of several places, given by their keys, or null if nobody can get to any of them. */
function nearestOf(search: Search, keys: Iterable<string>): Found | null {
  const goals = [...keys];
  for (;;) {
    const at = Math.min(...goals.map((key) => search.order.get(key) ?? Infinity));
    if (at < Infinity) {
      return search.found[at] as Found;
    }
    if (!lookFurther(search)) {
      return null;
    }
  }
}

/** Somebody or something to go to, and the map it is on. */
interface Target extends Point {
  readonly mapId: string;
  readonly id: string;
  readonly on?: 'touch' | 'search';
}

/** How to use something from a place next to it, or null if that does not work. */
function useFrom(content: Content, state: GameState, target: Target, place: Place): Errand | null {
  if (target.on === 'touch') {
    // Nobody can stay there if it carries them off, so the way there ends one step before.
    const onto = DIRECTIONS.find((direction) => same(stepFrom(place, direction), target));
    const isOpen = onto !== undefined && stepInto(searchFrom(content, state), place, onto) !== null;
    return isOpen ? { way: [onto], facing: null } : null;
  }
  const facing = DIRECTIONS.find((direction) =>
    target.on === undefined
      ? personInFront(content, { ...state, position: { ...place, facing: direction } })?.id === target.id
      : same(stepFrom(place, direction), target),
  );
  return facing === undefined ? null : { way: [], facing };
}

/** The squares around something. A counter may lie in between, but nothing is used from further away. */
const REACH = [-2, -1, 0, 1, 2].flatMap((x) =>
  [-2, -1, 0, 1, 2].filter((y) => Math.abs(x) + Math.abs(y) <= 2).map((y) => ({ x, y })),
);

/** The shortest way to one of several people or things, or null if there is none to any of them. */
export function nearestErrand(content: Content, state: GameState, ids: readonly string[]): Errand | null {
  const wanted = new Set(ids);
  const targets: readonly Target[] = Object.values(content.maps).flatMap((map) =>
    [...map.spots.filter(({ when }) => meets(state.flags, when)), ...visibleActors(map, state.flags)]
      .filter(({ id }) => wanted.has(id))
      .map((target) => ({ ...target, mapId: map.id })),
  );
  const uses = new Map<string, Errand>();
  for (const target of targets) {
    for (const { x, y } of REACH) {
      const place = { mapId: target.mapId, x: target.x + x, y: target.y + y };
      const key = keyOf(place);
      const use = uses.has(key) ? null : useFrom(content, state, target, place);
      if (use !== null) {
        uses.set(key, use);
      }
    }
  }
  const goal = nearestOf(searchFrom(content, state), uses.keys());
  if (goal === null) {
    return null;
  }
  const { way, facing } = uses.get(keyOf(goal.place)) as Errand;
  return { way: [...trace(goal), ...way], facing };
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
  const search = searchFrom(content, state);
  const place = way.reduce<Place>(
    (from, direction) => stepInto(search, from, direction) as Place,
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

/** How things stand after some switches have been used, the first of which is known. */
interface Standing {
  readonly state: GameState;
  readonly first: Errand | null;
  readonly search: Search;
  /** The flags in one word, to compare them. */
  readonly flags: string;
}

/** Whether somebody could walk to where another one stands, and find everything there just the same. */
const leadsTo = (one: Standing, other: Standing): boolean =>
  one.flags === other.flags && one.search.order.has(keyOf(other.state.position));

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
  const standing = (at: GameState, first: Errand | null): Standing => {
    const flags = Object.keys(at.flags).filter((flag) => at.flags[flag]);
    return { state: at, first, search: searchFrom(content, at), flags: flags.sort().join() };
  };
  const open: Standing[] = [standing(state, null)];
  for (const here of open) {
    for (const id of ids) {
      const errand = nearestErrand(content, here.state, [id]);
      if (errand === null) {
        continue;
      }
      const first = here.first ?? errand;
      const next = standing(afterwards(content, here.state, errand), first);
      if (open.some((one) => leadsTo(one, next))) {
        continue;
      }
      if (isOpen(next.state)) {
        return first;
      }
      // The loop goes on with whatever is added here.
      open.push(next);
    }
  }
  return null;
}
