import type { GameContent } from '../../src/content/types';
import type { Instruction } from '../../src/core/script/instructions';
import { meets, withFlag, type Condition, type Flags } from '../../src/core/state/conditions';
import { lookup } from '../../src/core/state/lookup';
import { DIRECTIONS, type Point } from '../../src/core/world/direction';
import type { WorldMap } from '../../src/core/world/map';
import { glide, landingsOn, standsAt, type Landings } from '../play/way';

/** What can become of somebody on a map with ice. */
export interface IceSurvey {
  /** Every square where somebody can come to a stop sooner or later, by its number on the map. */
  readonly reach: ReadonlySet<number>;
  /** Those from which there is no way off the map any more, whatever anybody tries. */
  readonly traps: ReadonlySet<number>;
}

/** Whether any of the ground is slippery. */
export function hasIce({ terrains }: GameContent, { terrain }: WorldMap): boolean {
  return [...new Set(terrain)].some((id) => lookup(terrains, id, 'terrain').slippery === true);
}

/** The flags that decide what is in the way on a map, or what happens to whoever steps somewhere. */
const flagsInTheWay = (content: GameContent, map: WorldMap): readonly string[] => {
  const solid = map.props.filter(({ prop }) =>
    lookup(content.props, prop, 'prop').solid.some((row) => row.includes('#')),
  );
  const touched = map.spots.filter(({ on }) => on === 'touch');
  const conditions = [...solid, ...map.actors, ...touched].flatMap(({ when }): readonly Condition[] => when);
  return [...new Set(conditions.map(({ flag }) => flag))];
};

/** What a script may do to some flags: turn only one of them, or all in their order. */
const turnsOf = (
  script: readonly Instruction[],
  flags: readonly string[],
): readonly (readonly Condition[])[] => {
  const turns = script.flatMap((line): readonly Condition[] =>
    line.op === 'set' && flags.includes(line.flag) ? [{ flag: line.flag, isSet: line.isSet }] : [],
  );
  return [...turns.map((turn) => [turn]), ...(turns.length > 1 ? [turns] : [])];
};

/**
 * Tries every slide on a map, at every moment of the story that makes a difference
 * there, and everything that can be used on the way.
 */
export function surveyIce(content: GameContent, map: WorldMap, starts: readonly Point[]): IceSurvey {
  const flags = flagsInTheWay(content, map);
  const size = map.width * map.height;
  const squareOf = ({ x, y }: Point): number => y * map.width + x;
  const pointOf = (square: number): Point => ({
    x: square % map.width,
    y: Math.floor(square / map.width),
  });
  const moments = Array.from({ length: 2 ** flags.length }, (_none, moment) =>
    Object.fromEntries(flags.flatMap((flag, bit) => ((moment >> bit) & 1 ? [[flag, true as const]] : []))),
  );
  const momentOf = (turned: Flags): number =>
    flags.reduce((sum, flag, bit) => sum + (turned[flag] ? 2 ** bit : 0), 0);
  const landings: readonly Landings[] = moments.map((moment) => landingsOn(content, map, moment));

  /** What can be used on this map, from how far away, and what that does. */
  const uses = [...map.spots, ...map.actors].flatMap((thing) => {
    const { x, y, when, script } = thing;
    const lines = lookup(content.scripts, script, 'script');
    const turns = turnsOf(lines, flags);
    const isWayOut = lines.some(({ op }) => op === 'warp');
    const reach = 'on' in thing && thing.on === 'touch' ? 0 : 1;
    return turns.length > 0 || isWayOut ? [{ x, y, when, reach, turns, isWayOut }] : [];
  });

  // A node is a square at a moment.
  const seen = new Set<number>();
  const queue: number[] = [];
  const cameFrom = Array.from({ length: moments.length * size }, (): number[] => []);
  const waysOut: number[] = [];
  const add = (node: number, from: number | null): void => {
    if (from !== null) {
      (cameFrom[node] as number[]).push(from);
    }
    if (!seen.has(node)) {
      seen.add(node);
      queue.push(node);
    }
  };
  moments.forEach((_moment, index) => {
    for (const start of starts) {
      add(index * size + squareOf(start), null);
    }
  });
  for (let node = queue.pop(); node !== undefined; node = queue.pop()) {
    const moment = Math.floor(node / size);
    const here = pointOf(node % size);
    const now = moments[moment] as Flags;
    const known = landings[moment] as Landings;
    if (!standsAt(content, map, known, here)) {
      waysOut.push(node);
      continue;
    }
    for (const direction of DIRECTIONS) {
      const end = glide(map, known, here, direction);
      if (end !== null) {
        add(moment * size + squareOf(end), node);
      }
    }
    for (const { x, y, when, reach, turns, isWayOut } of uses) {
      const isThere =
        Math.abs(x - here.x) + Math.abs(y - here.y) <= reach &&
        meets(now, when.filter(({ flag }) => flags.includes(flag)));
      if (isThere && isWayOut) {
        waysOut.push(node);
      }
      for (const turn of isThere ? turns : []) {
        const turned = turn.reduce((all, { flag, isSet }) => withFlag(all, flag, isSet), now);
        add(momentOf(turned) * size + squareOf(here), node);
      }
    }
  }

  const saved = new Set(waysOut);
  for (let node = waysOut.pop(); node !== undefined; node = waysOut.pop()) {
    for (const before of cameFrom[node] as number[]) {
      if (!saved.has(before)) {
        saved.add(before);
        waysOut.push(before);
      }
    }
  }
  return {
    reach: new Set([...seen].map((node) => node % size)),
    traps: new Set([...seen].filter((node) => !saved.has(node)).map((node) => node % size)),
  };
}
