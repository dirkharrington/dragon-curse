import { CHARACTERS } from '../../src/content/characters';
import { PROPS } from '../../src/content/props';
import type { GameContent } from '../../src/content/types';
import type { Instruction } from '../../src/core/script/instructions';
import type { Condition } from '../../src/core/state/conditions';
import { lookup } from '../../src/core/state/lookup';
import { DIRECTIONS, stepFrom, type Point } from '../../src/core/world/direction';
import { isOpenGround } from '../../src/core/world/explore';
import { isInside, terrainAt, type Position, type WorldMap } from '../../src/core/world/map';
import { hasIce, surveyIce } from './ice';
import { findRuleProblems } from './validateRules';
import { checkStory } from './validateStory';

/** Extra facts the checks need about the art. */
export interface ArtFacts {
  readonly characterSprites: ReadonlySet<string>;
  readonly enemyPictures: ReadonlySet<string>;
  readonly backgrounds: ReadonlySet<string>;
  readonly glyphs: ReadonlySet<string>;
  readonly awards: ReadonlySet<string>;
}

/** Ground that things can float on. */
const WATERS: readonly string[] = ['water', 'brook', 'sea', 'cold-sea'];

const at = ({ x, y }: Point): string => `${x}, ${y}`;

/** Whether a square is open at some point of the story: a hatch may be opened later. */
function isEverOpen(content: GameContent, map: WorldMap, point: Point): boolean {
  const flags = new Set(
    map.props.flatMap(({ prop, x, y, when }) => {
      const { width, height } = lookup(content.props, prop, 'prop');
      const isHere = point.x >= x && point.y >= y && point.x < x + width && point.y < y + height;
      return isHere ? when.map(({ flag }) => flag) : [];
    }),
  );
  const moments = [...flags].reduce<Record<string, true>[]>(
    (all, flag) => [...all, ...all.map((set) => ({ ...set, [flag]: true as const }))],
    [{}],
  );
  return moments.some((set) => isOpenGround(content, map, set, point));
}

/** Every square that can be walked to from the given ones, sooner or later. People only block on ice. */
function reachableFrom(
  content: GameContent,
  map: WorldMap,
  starts: readonly Point[],
  report: (what: string) => void,
): ReadonlySet<string> {
  if (hasIce(content, map)) {
    const { reach, traps } = surveyIce(content, map, starts);
    const nameOf = (square: number): string =>
      at({ x: square % map.width, y: Math.floor(square / map.width) });
    for (const trap of traps) {
      report(`nobody gets away from ${nameOf(trap)} any more`);
    }
    return new Set([...reach].map(nameOf));
  }
  const seen = new Set(starts.map(at));
  const queue = [...starts];
  for (let here = queue.pop(); here !== undefined; here = queue.pop()) {
    for (const direction of DIRECTIONS) {
      const next = stepFrom(here, direction);
      if (!seen.has(at(next)) && isEverOpen(content, map, next)) {
        seen.add(at(next));
        queue.push(next);
      }
    }
  }
  return seen;
}

/** Looks for mistakes that no single file can show. Returns one line for each. */
export function findProblems(content: GameContent, art: ArtFacts): readonly string[] {
  const problems: string[] = [];
  const report = (where: string, what: string): void => {
    problems.push(`${where}: ${what}`);
  };
  const { maps, scripts, props, items, songs, sounds } = content;

  for (const map of Object.values(maps)) {
    for (const { prop } of map.props) {
      if (!Object.hasOwn(props, prop)) {
        report(`map ${map.id}`, `has a "${prop}", which does not exist`);
      }
    }
  }
  if (problems.length > 0) {
    // Without knowing what blocks the way, nothing else can be judged.
    return problems;
  }

  const floating = new Set(PROPS.filter(({ floats }) => floats === true).map(({ id }) => id));
  const hanging = new Set(PROPS.filter(({ hangs }) => hangs === true).map(({ id }) => id));
  const speakers = new Set(CHARACTERS.map(({ name }) => name));
  const lines = Object.entries(scripts).flatMap(([id, script]) =>
    script.map((line): readonly [string, Instruction] => [`script ${id}`, line]),
  );

  // Flags: every one that is asked for must be set somewhere, and the reverse.
  const setFlags = new Set(
    lines.flatMap(([, line]) =>
      line.op === 'set' && line.isSet
        ? [line.flag]
        : line.op === 'give' && line.once !== null
          ? [line.once]
          : [],
    ),
  );
  const askedFlags = new Set<string>();
  const checkConditions = (where: string, conditions: readonly Condition[]): void => {
    for (const { flag } of conditions) {
      askedFlags.add(flag);
      if (!setFlags.has(flag)) {
        report(where, `asks for the flag "${flag}", which nothing sets`);
      }
    }
  };

  // Places: a door must lead somewhere you can stand.
  const arrivals = new Map<string, Point[]>();
  const checkArrival = (where: string, to: Position): void => {
    const map = maps[to.mapId];
    if (map === undefined) {
      report(where, `leads to the map "${to.mapId}", which does not exist`);
      return;
    }
    arrivals.set(to.mapId, [...(arrivals.get(to.mapId) ?? []), to]);
    if (!isOpenGround(content, map, {}, to)) {
      report(where, `leads into something solid at ${at(to)} on ${to.mapId}`);
    }
    if (map.exits.some((exit) => at(exit) === at(to))) {
      report(where, `arrives on top of an exit at ${at(to)} on ${to.mapId}`);
    }
  };
  checkArrival('start', content.start);

  // Scripts
  const usedScripts = new Set<string>([content.opening]);
  const checkScript = (where: string, id: string): void => {
    usedScripts.add(id);
    if (!Object.hasOwn(scripts, id)) {
      report(where, `runs the script "${id}", which does not exist`);
    }
  };
  checkScript('start', content.opening);

  const checkText = (where: string, text: string): void => {
    const missing = [...new Set(text.replaceAll(/\{(hero|name)\}/g, ''))].filter(
      (letter) => letter !== ' ' && !art.glyphs.has(letter),
    );
    if (missing.length > 0) {
      report(where, `uses letters the font does not have: ${missing.join(' ')}`);
    }
  };

  for (const [where, line] of lines) {
    if (line.op === 'say' || line.op === 'ask') {
      if (line.speaker !== null && !speakers.has(line.speaker)) {
        report(where, `"${line.speaker}" is not in the list of characters`);
      }
      checkText(where, line.text);
    }
    if (line.op === 'ask') {
      line.options.forEach(({ label, when = [] }) => {
        checkText(where, label);
        checkConditions(where, when);
      });
      if (line.options.every(({ when = [] }) => when.length > 0)) {
        report(where, `asks "${line.text}", and might leave no answer`);
      }
    }
    if (line.op === 'unless') {
      checkConditions(where, line.when);
    }
    if (line.op === 'spell') {
      line.hints.forEach((hint) => {
        checkText(where, hint);
      });
      line.notes.forEach((note) => {
        if (!Object.hasOwn(sounds, note)) {
          report(where, `plays "${note}", which does not exist`);
        }
      });
    }
    if (line.op === 'give' && !Object.hasOwn(items, line.itemId)) {
      report(where, `gives "${line.itemId}", which does not exist`);
    }
    if (line.op === 'sound' && !Object.hasOwn(sounds, line.soundId)) {
      report(where, `plays "${line.soundId}", which does not exist`);
    }
    if (line.op === 'warp') {
      checkArrival(where, line.to);
    }
  }

  // Maps, first what they hold and then whether it can be reached.
  for (const map of Object.values(maps)) {
    map.exits.forEach((exit) => {
      checkArrival(`map ${map.id}`, exit.to);
    });
  }
  for (const map of Object.values(maps)) {
    const where = `map ${map.id}`;
    checkText(where, map.name);
    for (const { music, when } of [{ music: map.music, when: [] }, ...map.later]) {
      checkConditions(where, when);
      if (!Object.hasOwn(songs, music)) {
        report(where, `plays "${music}", which does not exist`);
      }
    }
    for (const placed of map.props) {
      const prop = lookup(props, placed.prop, 'prop');
      checkConditions(where, placed.when);
      if (!isInside(map, { x: placed.x + prop.width - 1, y: placed.y + prop.height - 1 })) {
        report(where, `has a ${placed.prop} at ${at(placed)} that sticks out of the map`);
      } else {
        const ground = lookup(content.terrains, terrainAt(map, placed) as string, 'terrain');
        const belongs = floating.has(placed.prop)
          ? WATERS.includes(ground.id)
          : ground.walkable !== hanging.has(placed.prop) && !WATERS.includes(ground.id);
        if (!belongs) {
          report(where, `has a ${placed.prop} at ${at(placed)} on ${ground.id}`);
        }
      }
    }

    const reach = reachableFrom(content, map, arrivals.get(map.id) ?? [], (what) => {
      report(where, what);
    });
    for (const id of Object.keys(map.zones)) {
      if (content.terrains[id]?.slippery === true) {
        report(where, `has creatures on ${id}, where nobody comes to a stop`);
      }
    }
    const besideReach = (point: Point): boolean =>
      DIRECTIONS.some((direction) => reach.has(at(stepFrom(point, direction))));
    const overCounter = (point: Point): boolean =>
      DIRECTIONS.some((direction) => {
        const counter = stepFrom(point, direction);
        return (
          map.props.some((placed) => {
            const prop = lookup(props, placed.prop, 'prop');
            return (
              prop.counter &&
              counter.y >= placed.y &&
              counter.y < placed.y + prop.height &&
              counter.x >= placed.x &&
              counter.x < placed.x + prop.width
            );
          }) && reach.has(at(stepFrom(counter, direction)))
        );
      });

    if (reach.size === 0) {
      report(where, 'cannot be reached from anywhere');
    }
    for (const actor of map.actors) {
      checkConditions(where, actor.when);
      checkScript(`${where}, ${actor.id}`, actor.script);
      if (!art.characterSprites.has(actor.sprite)) {
        report(where, `${actor.id} uses the sprite "${actor.sprite}", which does not exist`);
      }
      const flags = Object.fromEntries(
        actor.when.flatMap(({ flag, isSet }) => (isSet ? [[flag, true as const]] : [])),
      );
      if (!isOpenGround(content, map, flags, actor)) {
        report(where, `${actor.id} stands inside something at ${at(actor)}`);
      }
      if (!besideReach(actor) && !overCounter(actor)) {
        report(where, `${actor.id} at ${at(actor)} cannot be reached`);
      }
    }
    for (const spot of map.spots) {
      checkConditions(where, spot.when);
      checkScript(`${where}, ${spot.id}`, spot.script);
      const canUse = spot.on === 'touch' ? reach.has(at(spot)) : reach.has(at(spot)) || besideReach(spot);
      if (!canUse) {
        report(where, `${spot.id} at ${at(spot)} cannot be reached`);
      }
    }
    for (const exit of map.exits) {
      if (!reach.has(at(exit))) {
        report(where, `the exit at ${at(exit)} cannot be reached`);
      }
    }
  }

  // Shrines lead to each other only once they have been reached on foot, so this comes last.
  for (const { id, name, region, about, to, when } of content.travel) {
    const where = `travel ${id}`;
    checkText(where, name + region + about);
    checkConditions(where, when);
    checkArrival(where, to);
    const shrine = stepFrom(to, to.facing);
    const isThere = maps[to.mapId]?.spots.some(
      (spot) => at(spot) === at(shrine) && scripts[spot.script]?.some(({ op }) => op === 'shrine'),
    );
    if (isThere === false) {
      report(where, 'does not end in front of a shrine');
    }
  }

  problems.push(...findRuleProblems(content, art, checkText));
  checkStory(content, art.awards, {
    report,
    checkText,
    checkConditions,
    isEverOpen: (map, point) => isEverOpen(content, map, point),
  });

  for (const flag of setFlags) {
    if (!askedFlags.has(flag)) {
      report('scripts', `the flag "${flag}" is set but nothing asks for it`);
    }
  }
  for (const id of Object.keys(scripts)) {
    if (!usedScripts.has(id)) {
      report(`script ${id}`, 'is never run');
    }
  }
  return problems;
}
