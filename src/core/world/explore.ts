import { riskEncounter } from '../battle/encounters';
import { startScript } from '../script/run';
import { meets, type Flags } from '../state/conditions';
import type { GameEvent, Outcome } from '../state/events';
import { lookup } from '../state/lookup';
import { isFree, type Content, type GameState } from '../state/state';
import { opposite, stepFrom, type Direction, type Point } from './direction';
import { isInside, terrainAt, type Actor, type PlacedProp, type Prop, type Spot, type WorldMap } from './map';

const isAt = (a: Point, b: Point): boolean => a.x === b.x && a.y === b.y;

/** The map the party is on. */
export function currentMap(content: Content, state: GameState): WorldMap {
  return lookup(content.maps, state.position.mapId, 'map');
}

/** The people who are on the map at this point of the story. */
export function visibleActors(map: WorldMap, flags: Flags): readonly Actor[] {
  return map.actors.filter((actor) => meets(flags, actor.when));
}

/** The props that are on the map at this point of the story. */
export function visibleProps(map: WorldMap, flags: Flags): readonly PlacedProp[] {
  return map.props.filter((prop) => meets(flags, prop.when));
}

/** The song that belongs to a map at this point of the story. */
export function musicOf(map: WorldMap, flags: Flags): string {
  return map.later.findLast(({ when }) => meets(flags, when))?.music ?? map.music;
}

/** Whether a prop of a certain kind covers a square. `isKind` gets the prop, and how solid it is there. */
const isCovered = (
  content: Content,
  map: WorldMap,
  flags: Flags,
  at: Point,
  isKind: (prop: Prop, mark: string) => boolean,
): boolean =>
  map.props.some((placed) => {
    // Where it stands rules out nearly all of them, so that comes first and the flags come last.
    if (at.y < placed.y || at.x < placed.x) {
      return false;
    }
    const prop = lookup(content.props, placed.prop, 'prop');
    const mark = prop.solid[at.y - placed.y]?.[at.x - placed.x];
    return mark !== undefined && isKind(prop, mark) && meets(flags, placed.when);
  });

/** Whoever stands on a square at this point of the story. */
const actorAt = (map: WorldMap, flags: Flags, at: Point): Actor | undefined =>
  map.actors.find((actor) => isAt(actor, at) && meets(flags, actor.when));

/** Whether the ground and the props leave a square free, ignoring people. */
export function isOpenGround(content: Content, map: WorldMap, flags: Flags, at: Point): boolean {
  const id = terrainAt(map, at);
  if (id === null) {
    return false;
  }
  const { walkable, sailable = false } = lookup(content.terrains, id, 'terrain');
  return (
    (map.travel === 'ship' ? sailable : walkable) &&
    !isCovered(content, map, flags, at, (_prop, mark) => mark === '#')
  );
}

/** Whether the party can step onto a square right now. */
export function canEnter(content: Content, map: WorldMap, flags: Flags, at: Point): boolean {
  return isOpenGround(content, map, flags, at) && actorAt(map, flags, at) === undefined;
}

const spotAt = (
  map: WorldMap,
  flags: Flags,
  at: Point,
  on: Spot['on'],
): Spot | undefined =>
  map.spots.find((spot) => spot.on === on && isAt(spot, at) && meets(flags, spot.when));

/** Whether nobody can stop on a square before something is in the way. */
export function isSlippery(content: Content, map: WorldMap, at: Point): boolean {
  return lookup(content.terrains, terrainAt(map, at) as string, 'terrain').slippery === true;
}

/**
 * Takes one step, or only turns when the way is blocked. On ice, one step leads to the
 * next until something is in the way. `encounterRate` is how much a step counts towards
 * the next battle.
 */
export function move(
  content: Content,
  state: GameState,
  direction: Direction,
  encounterRate = 1,
): Outcome {
  if (!isFree(state)) {
    return { state, events: [] };
  }
  const map = currentMap(content, state);
  const from: Point = { x: state.position.x, y: state.position.y };
  const to = stepFrom(from, direction);

  if (!canEnter(content, map, state.flags, to)) {
    return {
      state: { ...state, position: { ...state.position, facing: direction } },
      events: [{ type: 'blocked', direction }],
    };
  }

  const events: GameEvent[] = [{ type: 'moved', from, to, direction }];
  const walked: GameState = {
    ...state,
    position: { mapId: map.id, ...to, facing: direction },
    steps: state.steps + 1,
  };

  const exit = map.exits.find((candidate) => isAt(candidate, to));
  if (exit !== undefined) {
    events.push({ type: 'mapChanged', to: exit.to });
    return { state: { ...walked, position: exit.to }, events };
  }

  const spot = spotAt(map, state.flags, to, 'touch');
  if (spot !== undefined) {
    const outcome = startScript(content, walked, spot.script);
    return { state: outcome.state, events: [...events, ...outcome.events] };
  }

  if (isSlippery(content, map, to)) {
    // Whoever comes to a stop here has not run into anything that would be worth a sound.
    const isStopped = !canEnter(content, map, state.flags, stepFrom(to, direction));
    const further = isStopped ? { state: walked, events: [] } : move(content, walked, direction, encounterRate);
    return { state: further.state, events: [...events, ...further.events] };
  }

  const zoneId = map.zones[terrainAt(map, to) as string];
  if (zoneId === undefined) {
    return { state: walked, events };
  }
  const risk = riskEncounter(content, walked, zoneId, encounterRate);
  return { state: risk.state, events: [...events, ...risk.events] };
}

/** The person in front of the party, also when a counter stands between them. */
export function personInFront(content: Content, state: GameState): Actor | undefined {
  const map = currentMap(content, state);
  const { flags, position } = state;
  const front = stepFrom(position, position.facing);
  const beside = actorAt(map, flags, front);
  if (beside !== undefined) {
    return beside;
  }
  const isCounter = isCovered(content, map, flags, front, (prop) => prop.counter);
  return isCounter ? actorAt(map, flags, stepFrom(front, position.facing)) : undefined;
}

/** Talks to whoever is in front, or searches the square in front or underfoot. */
export function interact(content: Content, state: GameState): Outcome {
  if (!isFree(state)) {
    return { state, events: [] };
  }
  const map = currentMap(content, state);
  const { flags, position } = state;

  const actor = personInFront(content, state);
  if (actor !== undefined) {
    const outcome = startScript(content, state, actor.script);
    return {
      state: outcome.state,
      events: [
        { type: 'actorTurned', actorId: actor.id, direction: opposite(position.facing) },
        ...outcome.events,
      ],
    };
  }

  const front = stepFrom(position, position.facing);
  const spot =
    (isInside(map, front) ? spotAt(map, flags, front, 'search') : undefined) ??
    spotAt(map, flags, position, 'search');
  return spot === undefined ? { state, events: [] } : startScript(content, state, spot.script);
}
