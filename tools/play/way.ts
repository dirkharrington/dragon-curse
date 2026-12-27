import { perform } from '../../src/core/engine';
import type { Command } from '../../src/core/state/events';
import { isFree, type Content, type GameState } from '../../src/core/state/state';
import type { Instruction } from '../../src/core/script/instructions';
import { meets, type Flags } from '../../src/core/state/conditions';
import { lookup } from '../../src/core/state/lookup';
import { DIRECTIONS, stepFrom, type Direction, type Point } from '../../src/core/world/direction';
import { canEnter, isSlippery, personInFront, visibleActors, visibleProps } from '../../src/core/world/explore';
import { isInside, type Spot, type WorldMap } from '../../src/core/world/map';

/** A square on one of the maps. */
export interface Place extends Point {
  readonly mapId: string;
}

/** How to get to something, and which way to look before pressing the button. */
export interface Errand {
  readonly way: readonly Direction[];
  /** Null when it happens by itself on arrival. */
  readonly facing: Direction | null;
  /** Which answer to give there, if it is not the first. */
  readonly answer?: number;
}

const same = (a: Point, b: Point): boolean => a.x === b.x && a.y === b.y;
const nameOf = ({ mapId, x, y }: Place): string => `${mapId} ${x},${y}`;

/** Every square in the world has a number, so that looking for ways is quick. */
interface Atlas {
  readonly maps: readonly WorldMap[];
  /** The number of the first square of each map, by its name and in the order of the maps. */
  readonly starts: ReadonlyMap<string, number>;
  readonly firsts: readonly number[];
  /** Which map each square is on. */
  readonly mapAt: Uint16Array;
}

const atlases = new WeakMap<Content, Atlas>();

function atlasOf(content: Content): Atlas {
  const known = atlases.get(content);
  if (known !== undefined) {
    return known;
  }
  const maps = Object.values(content.maps);
  const starts = new Map<string, number>();
  let size = 0;
  for (const { id, width, height } of maps) {
    starts.set(id, size);
    size += width * height;
  }
  const mapAt = new Uint16Array(size);
  maps.forEach(({ id, width, height }, index) => {
    const start = starts.get(id) as number;
    mapAt.fill(index, start, start + width * height);
  });
  const atlas = { maps, starts, firsts: [...starts.values()], mapAt };
  atlases.set(content, atlas);
  return atlas;
}

const numberOf = (content: Content, { mapId, x, y }: Place): number =>
  (atlasOf(content).starts.get(mapId) as number) + y * lookup(content.maps, mapId, 'map').width + x;

/** The map that a numbered square is on, and where it is there. */
function squareAt(content: Content, square: number): Place {
  const { maps, firsts, mapAt } = atlasOf(content);
  const at = mapAt[square] as number;
  const { id, width } = maps[at] as WorldMap;
  const index = square - (firsts[at] as number);
  return { mapId: id, x: index % width, y: Math.floor(index / width) };
}

/**
 * Where somebody is carried who steps on a square, or null if they stay there or nobody can tell.
 *
 * @param map With only those spots that something happens on right now.
 */
function carriedFrom({ scripts }: Content, map: WorldMap, flags: Flags, at: Point): Place | null {
  const spot = map.spots.find((one) => same(one, at));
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

/** Nobody can go there. */
const NOWHERE = -1;
/** Nobody has tried yet. */
const UNKNOWN = -2;
/** What comes of a step onto each square of a map, row by row. */
export interface Landings {
  /** The number of the square where it leads, or `NOWHERE`. */
  readonly to: Int32Array;
  /** Whether it goes on from there, because of the ice. */
  readonly slides: Uint8Array;
  /** Where a step from each square ends, in each direction, or `UNKNOWN` if nobody has taken it so far. */
  readonly steps: Int32Array;
}

/** What is known about a map: the flags that open and close ways on it, and its landings so far. */
interface Survey {
  readonly flags: readonly string[];
  readonly landings: Map<string, Landings>;
}

const surveys = new WeakMap<Content, Map<WorldMap, Survey>>();

/** Every flag that decides who or what stands on a map, or where a step onto it leads. */
export const flagsThatMatter = ({ scripts }: Content, map: WorldMap): readonly string[] => {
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

function landOn(content: Content, map: WorldMap, flags: Flags, at: Point): number {
  if (!canEnter(content, map, flags, at)) {
    return NOWHERE;
  }
  const away = map.exits.find((one) => same(one, at))?.to ?? carriedFrom(content, map, flags, at);
  return numberOf(content, away ?? { mapId: map.id, x: at.x, y: at.y });
}

/** Works out the landings of a map only once for all times at which they are the same. */
export function landingsOn(content: Content, map: WorldMap, flags: Flags): Landings {
  const survey = surveyOf(content, map);
  const key = survey.flags.filter((flag) => flags[flag]).join();
  const landings = survey.landings.get(key) ?? lookAt(content, map, flags);
  survey.landings.set(key, landings);
  return landings;
}

function lookAt(content: Content, wholeMap: WorldMap, flags: Flags): Landings {
  // What is not there at this moment need not be looked at for every single square.
  const map: WorldMap = {
    ...wholeMap,
    props: visibleProps(wholeMap, flags),
    actors: visibleActors(wholeMap, flags),
    spots: wholeMap.spots.filter(({ on, when }) => on === 'touch' && meets(flags, when)),
  };
  const squares = Array.from({ length: map.width * map.height }, (_none, index) => ({
    x: index % map.width,
    y: Math.floor(index / map.width),
  }));
  const to = Int32Array.from(squares, (at) => landOn(content, map, flags, at));
  const slides = Uint8Array.from(squares, (at) => {
    const isHeld =
      map.exits.some((exit) => same(exit, at)) ||
      map.spots.some((spot) => same(spot, at));
    return isSlippery(content, map, at) && !isHeld ? 1 : 0;
  });
  return { to, slides, steps: new Int32Array(squares.length * DIRECTIONS.length).fill(UNKNOWN) };
}

/** Whether somebody who comes to a square stays there, and is not led or carried away. */
export function standsAt(content: Content, map: WorldMap, { to }: Landings, { x, y }: Point): boolean {
  return to[y * map.width + x] === numberOf(content, { mapId: map.id, x, y });
}

/**
 * The square of a map where a step ends, with the whole slide if there is ice, or null if
 * the way is blocked. What waits there may lead somewhere else.
 */
export function glide(map: WorldMap, { to, slides }: Landings, from: Point, direction: Direction): Point | null {
  const isOpen = (at: Point): boolean => isInside(map, at) && to[at.y * map.width + at.x] !== NOWHERE;
  let end = stepFrom(from, direction);
  if (!isOpen(end)) {
    return null;
  }
  for (let next = stepFrom(end, direction); slides[end.y * map.width + end.x] === 1 && isOpen(next); ) {
    end = next;
    next = stepFrom(end, direction);
  }
  return end;
}

/** Everywhere somebody can go from one place, the nearest first, as far as anybody has looked. */
interface Search {
  readonly content: Content;
  readonly flags: Flags;
  /** The squares found so far. The search began at the first. */
  readonly found: number[];
  /** For each of them, which one it was found from, and in what direction. */
  readonly steps: { readonly from: number; readonly direction: Direction }[];
  /** Where in that list each square of the world stands, from 1, or 0 if it has not been found. */
  readonly order: Uint32Array;
  /** How many of them have been looked around from. */
  done: number;
  readonly atlas: Atlas;
  /** The landings of each map that has come up, in the order of the maps. */
  readonly landings: (Landings | undefined)[];
}

/** The number of the square to which a step leads, through a door if there is one, or `NOWHERE`. */
function stepInto({ content, flags, atlas, landings }: Search, square: number, direction: Direction): number {
  const at = atlas.mapAt[square] as number;
  const map = atlas.maps[at] as WorldMap;
  const known = (landings[at] ??= landingsOn(content, map, flags));
  // Games are made of millions of steps, and most of them have been taken before.
  const step = (square - (atlas.firsts[at] as number)) * DIRECTIONS.length + DIRECTIONS.indexOf(direction);
  if (known.steps[step] === UNKNOWN) {
    const end = glide(map, known, squareAt(content, square), direction);
    known.steps[step] = end === null ? NOWHERE : (known.to[end.y * map.width + end.x] as number);
  }
  return known.steps[step] as number;
}

/** The last search, so that somebody who looks for several things from one place looks only once. */
const searches = new WeakMap<Flags, Search>();

function searchFrom(content: Content, { flags, position }: GameState): Search {
  const start = numberOf(content, position);
  const last = searches.get(flags);
  if (last?.content === content && last.found[0] === start) {
    return last;
  }
  const atlas = atlasOf(content);
  const order = new Uint32Array(atlas.mapAt.length);
  order[start] = 1;
  const search: Search = {
    content,
    flags,
    found: [start],
    // Nobody ever asks for the first one, which leads nowhere.
    steps: [{ from: 0, direction: 'down' }],
    order,
    done: 0,
    atlas,
    // The ground is the same from wherever somebody sets out.
    landings: last?.content === content ? last.landings : [],
  };
  searches.set(flags, search);
  return search;
}

/** Looks around from the next place of a search. Tells whether there was one left. */
function lookFurther(search: Search): boolean {
  const { found, steps, order, done } = search;
  const from = found[done];
  if (from === undefined) {
    return false;
  }
  for (const direction of DIRECTIONS) {
    const square = stepInto(search, from, direction);
    if (square !== NOWHERE && order[square] === 0) {
      steps.push({ from: done, direction });
      order[square] = found.push(square);
    }
  }
  search.done += 1;
  return true;
}

/** The steps that led to the place that was found as number so and so, from the first to the last. */
function trace({ steps }: Search, index: number): readonly Direction[] {
  const way: Direction[] = [];
  for (let at = index; at > 0; ) {
    const { from, direction } = steps[at] as Search['steps'][number];
    way.push(direction);
    at = from;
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
    const square = search.found[index];
    if (square !== undefined) {
      if (isGoal(squareAt(content, square))) {
        return trace(search, index);
      }
      index += 1;
    }
  }
  return null;
}

/** Which of several squares was found first, by its place in the search, or null if none can be reached. */
function nearestOf(search: Search, squares: ReadonlyMap<number, unknown>): number | null {
  const { found, order } = search;
  const known = [...squares.keys()].flatMap((square) => order[square] || []);
  if (known.length > 0) {
    return Math.min(...known) - 1;
  }
  for (let index = found.length; index < found.length || lookFurther(search); ) {
    const square = found[index];
    if (square !== undefined) {
      if (squares.has(square)) {
        return index;
      }
      index += 1;
    }
  }
  return null;
}

/** Somebody or something to go to, and the map it is on. */
interface Target extends Point {
  readonly mapId: string;
  readonly id: string;
  readonly on?: 'touch' | 'search';
}

/** Everybody and everything by name, whether they are there right now or not. */
type Directory = ReadonlyMap<string, readonly (Target & Pick<Spot, 'when'>)[]>;

const directories = new WeakMap<Content, Directory>();

function directoryOf(content: Content): Directory {
  const known = directories.get(content);
  if (known !== undefined) {
    return known;
  }
  const directory = new Map<string, (Target & Pick<Spot, 'when'>)[]>();
  for (const { id: mapId, spots, actors } of Object.values(content.maps)) {
    for (const target of [...spots, ...actors]) {
      directory.set(target.id, [...(directory.get(target.id) ?? []), { ...target, mapId }]);
    }
  }
  directories.set(content, directory);
  return directory;
}

/** How to use something from a place next to it, or null if that does not work. */
function useFrom(content: Content, state: GameState, target: Target, place: Place): Errand | null {
  if (target.on === 'touch') {
    // Nobody can stay there if it carries them off, so the way there ends one step before.
    const onto = DIRECTIONS.find((direction) => same(stepFrom(place, direction), target));
    const isOpen =
      onto !== undefined &&
      stepInto(searchFrom(content, state), numberOf(content, place), onto) !== NOWHERE;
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
  const present = ids
    .flatMap((id) => directoryOf(content).get(id) ?? [])
    .filter(({ when }) => meets(state.flags, when));
  const uses = new Map<number, Errand>();
  for (const target of present) {
    for (const { x, y } of REACH) {
      const place = { mapId: target.mapId, x: target.x + x, y: target.y + y };
      if (isInside(lookup(content.maps, target.mapId, 'map'), place)) {
        const square = numberOf(content, place);
        const use = uses.has(square) ? null : useFrom(content, state, target, place);
        if (use !== null) {
          uses.set(square, use);
        }
      }
    }
  }
  const search = searchFrom(content, state);
  const goal = nearestOf(search, uses);
  if (goal === null) {
    return null;
  }
  const { way, facing } = uses.get(search.found[goal] as number) as Errand;
  return { way: [...trace(search, goal), ...way], facing };
}

/** The way to a person, to something that can be searched, or onto a square that starts something. */
export function errandFor(content: Content, state: GameState, id: string): Errand {
  const errand = nearestErrand(content, state, [id]);
  if (errand === null) {
    throw new Error(`There is no way to "${id}" from ${nameOf(state.position)}`);
  }
  return errand;
}

/** The maps on which there is somebody or something with one of these names. */
export const mapsWith = (content: Content, ids: readonly string[]): readonly string[] =>
  ids.flatMap((id) => directoryOf(content).get(id) ?? []).map(({ mapId }) => mapId);

const doors = new WeakMap<Content, ReadonlyMap<string, ReadonlySet<string>>>();

/** Where one can get to from each map, whatever has to happen first: through its doors, and wherever its scripts carry people. */
function doorsOf(content: Content): ReadonlyMap<string, ReadonlySet<string>> {
  const known = doors.get(content);
  if (known !== undefined) {
    return known;
  }
  const leads = new Map(
    Object.values(content.maps).map(({ id, exits, spots, actors }) => {
      const warps = [...spots, ...actors]
        .flatMap(({ script }) => lookup(content.scripts, script, 'script'))
        .flatMap((step) => (step.op === 'warp' ? [step.to.mapId] : []));
      return [id, new Set([...exits.map(({ to }) => to.mapId), ...warps])] as const;
    }),
  );
  doors.set(content, leads);
  return leads;
}

/** The maps that are fewer doors away from one of several others than the one to set out from. */
export function mapsTowards(content: Content, from: string, to: readonly string[]): ReadonlySet<string> {
  const nearer = new Set(to);
  for (let isGrowing = true; isGrowing && !nearer.has(from); ) {
    const next = [...doorsOf(content)].filter(([id, leads]) => !nearer.has(id) && [...leads].some((map) => nearer.has(map)));
    if (next.some(([id]) => id === from)) {
      return nearer;
    }
    next.forEach(([id]) => nearer.add(id));
    isGrowing = next.length > 0;
  }
  return new Set();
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

/** How many answers there are at this moment, or 0 if nobody has asked anything. */
function answersTo({ scripts }: Content, { script, flags }: GameState): number {
  const question = script && lookup(scripts, script.scriptId, 'script')[script.line];
  return question?.op === 'ask' ? question.options.filter(({ when = [] }) => meets(flags, when)).length : 0;
}

/**
 * How things stand after an errand has been done, and which answer was given to every question
 * there. It is the first one, or if that leaves everything as it was, the first that does not.
 */
function afterwards(content: Content, state: GameState, { way, facing }: Errand): Required<Pick<Errand, 'answer'>> & { readonly state: GameState } {
  const search = searchFrom(content, state);
  const square = way.reduce(
    (from, direction) => stepInto(search, from, direction),
    numberOf(content, state.position),
  );
  const { mapId, x, y } = squareAt(content, square);
  const position = { mapId, x, y, facing: facing as Direction };
  const begin = perform(content, { ...state, position }, { type: 'interact' }).state;
  const goOn = (answer: number): GameState => {
    let next = begin;
    while (!isFree(next)) {
      const answers = answersTo(content, next);
      const command: Command = answers > 0 ? { type: 'choose', option: Math.min(answer, answers - 1) } : { type: 'continue' };
      next = perform(content, next, command).state;
    }
    return next;
  };
  const first = goOn(0);
  const isSame = (after: GameState): boolean => after.flags === begin.flags && after.position === begin.position;
  for (let answer = 1; isSame(first) && answer < answersTo(content, begin); answer += 1) {
    const other = goOn(answer);
    if (!isSame(other)) {
      return { state: other, answer };
    }
  }
  return { state: first, answer: 0 };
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
  one.flags === other.flags && one.search.order[other.search.found[0] as number] !== 0;

/** Whoever has tried this many ways to set all the switches may stop. The mirrors of Qasr need 36. */
const MOST_STANDINGS = 120;
/** The same for the switches on a single map. */
const MOST_STANDINGS_HERE = 120;

/**
 * What to use first when there is no way to somewhere: the chain, the lever or the
 * ship after which there is one, over as many of them as it takes. Null if none helps.
 */
export function switchTowards(
  content: Content,
  state: GameState,
  isOpen: (state: GameState) => boolean,
): Errand | null {
  const here = switchesOn(content, [lookup(content.maps, state.position.mapId, 'map')]);
  const all = switchesOn(content, Object.values(content.maps));
  // Most ways are opened close by, and there are far too many levers in the world to try them all.
  return (
    tryOut(content, state, isOpen, here, MOST_STANDINGS_HERE) ??
    (here.length < all.length ? tryOut(content, state, isOpen, all, MOST_STANDINGS) : null)
  );
}

/** Everything on some maps that opens ways again and again. */
const switchesOn = (content: Content, maps: readonly WorldMap[]): readonly string[] =>
  maps.flatMap(({ spots }) =>
    spots
      .filter(({ on, script }) => on === 'search' && isSwitch(lookup(content.scripts, script, 'script')))
      .map(({ id }) => id),
  );

function tryOut(
  content: Content,
  state: GameState,
  isOpen: (state: GameState) => boolean,
  ids: readonly string[],
  most: number,
): Errand | null {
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
      const { state: after, answer } = afterwards(content, here.state, errand);
      const first = here.first ?? (answer > 0 ? { ...errand, answer } : errand);
      const next = standing(after, first);
      if (open.some((one) => leadsTo(one, next))) {
        continue;
      }
      if (isOpen(next.state)) {
        return first;
      }
      // The loop goes on with whatever is added here.
      if (open.push(next) === most) {
        return null;
      }
    }
  }
  return null;
}
