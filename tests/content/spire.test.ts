import { describe, expect, it } from 'vitest';

import { perform } from '../../src/core/engine';
import { meets } from '../../src/core/state/conditions';
import { lookup } from '../../src/core/state/lookup';
import { isFree, type GameState } from '../../src/core/state/state';
import type { Position, WorldMap } from '../../src/core/world/map';
import { stepFrom, type Direction, type Point } from '../../src/core/world/direction';
import type { GameContent } from '../../src/content/types';
import { buildContent } from '../../tools/content/build';
import { nearestErrand } from '../../tools/play/way';
import { makeState } from '../helpers/world';

const content = buildContent();

const WORDS = ['bridge', 'door', 'lamp', 'nothing', 'cat', 'soup'] as const;
type Word = (typeof WORDS)[number];

/** A floor of the Spire, and what somebody can know who walks onto it for the first time. */
interface Floor {
  readonly id: string;
  /** The map from which people come here first. */
  readonly after: string;
  readonly up: string;
  readonly known: readonly Word[];
}
const FLOORS: readonly Floor[] = [
  { id: 'spire-one', after: 'spire-moor', up: 'one-up', known: [] },
  { id: 'spire-two', after: 'spire-one', up: 'two-up', known: ['bridge'] },
  { id: 'spire-three', after: 'spire-two', up: 'three-up', known: ['bridge', 'door'] },
  { id: 'spire-four', after: 'spire-three', up: 'four-up', known: ['bridge', 'door', 'lamp'] },
  { id: 'spire-five', after: 'spire-four', up: 'last-door-0', known: ['bridge', 'door', 'lamp', 'nothing'] },
];

/** Somebody who knows some words, and has some of them in their hand. The others lie about on another floor. */
const visitor = (position: Position, known: readonly Word[], held: readonly Word[]): GameState => ({
  ...makeState(content),
  position,
  bag: Object.fromEntries(held.map((word) => [`word-${word}`, 1])),
  flags: Object.fromEntries(
    [
      // The captain is a matter of swords. Whether the way past him opens is shown by every whole game.
      ...['saw-spire', 'beat-morrow', 'met-morrow', 'saw-long-table', 'saw-last-door'],
      ...known.map((word) => `knows-${word}`),
      ...held.map((word) => `has-${word}`),
    ].map((flag) => [flag, true] as const),
  ),
});

const subsets = <T>(all: readonly T[]): readonly (readonly T[])[] =>
  all.reduce<readonly (readonly T[])[]>((sets, one) => [...sets, ...sets.map((set) => [...set, one])], [[]]);

/** Every way from a map to others: through its doors, and by whatever carries people off. */
const waysFrom = ({ exits, spots, actors }: WorldMap): readonly Position[] => [
  ...exits.map(({ to }) => to),
  ...[...spots, ...actors]
    .flatMap(({ script }) => lookup(content.scripts, script, 'script'))
    .flatMap((line) => (line.op === 'warp' ? [line.to] : [])),
];

/** Every way onto a floor: up or down the stairs, and by shrine, which is also where somebody wakes up after a defeat. */
const entrancesOf = (floor: string): readonly Position[] =>
  [...Object.values(content.maps).flatMap(waysFrom), ...content.travel.map(({ to }) => to)]
    .filter(({ mapId }) => mapId === floor)
    .filter(({ x, y }, index, all) => index === all.findIndex((other) => other.x === x && other.y === y));

/** What there is to do with words on a floor. Everything else leaves the ways as they are. */
const deedsOn = (floor: string): readonly string[] => {
  const { actors, spots } = lookup(content.maps, floor, 'map');
  return [...actors, ...spots]
    .filter(({ script }) =>
      lookup(content.scripts, script, 'script').some(
        (line) => (line.op === 'give' || line.op === 'take') && line.itemId.startsWith('word-'),
      ),
    )
    .map(({ id }) => id);
};

/** Everything that can come of using something, one state for every answer. */
function outcomes(world: GameContent, state: GameState): readonly GameState[] {
  if (isFree(state)) {
    return [state];
  }
  const { scriptId, line } = state.script as NonNullable<GameState['script']>;
  const question = lookup(world.scripts, scriptId, 'script')[line];
  if (question?.op !== 'ask') {
    return outcomes(world, perform(world, state, { type: 'continue' }).state);
  }
  return question.options
    .filter(({ when = [] }) => meets(state.flags, when))
    .flatMap((_, option) => outcomes(world, perform(world, state, { type: 'choose', option }).state));
}

/**
 * Walks through everything that can be done with words on a floor, in any order, and tells
 * from where nothing leads to the stairs up any more. Nobody leaves the floor in between.
 */
function explore(
  { id, up }: Floor,
  starts: readonly GameState[],
  scripts = content.scripts,
): { readonly all: number; readonly stuck: readonly string[] } {
  const floor = { ...lookup(content.maps, id, 'map'), exits: [] };
  const world = { ...content, scripts, maps: { ...content.maps, [id]: floor } };
  const deeds = deedsOn(id).filter((deed) => deed !== up);
  const nameOf = (state: GameState, within: readonly string[]): string =>
    [...Object.keys(state.flags).filter((flag) => state.flags[flag]).sort(), '|', ...within].join(' ');

  interface Node {
    readonly name: string;
    readonly state: GameState;
    readonly within: readonly string[];
    readonly from: Set<string>;
  }
  const nodes = new Map<string, Node>();
  const queue: Node[] = [];
  const open: string[] = [];
  const add = (state: GameState, from: string | null): void => {
    const within = [...deeds, up].filter((deed) => nearestErrand(world, state, [deed]) !== null);
    const name = nameOf(state, within);
    const known = nodes.get(name);
    if (known !== undefined) {
      if (from !== null) known.from.add(from);
      return;
    }
    const node: Node = { name, state, within, from: new Set(from === null ? [] : [from]) };
    nodes.set(name, node);
    queue.push(node);
    if (within.includes(up)) open.push(name);
  };

  starts.forEach((start) => { add(start, null); });
  for (const { name, state, within } of queue) {
    for (const deed of within.filter((one) => one !== up)) {
      const { way, facing } = nearestErrand(world, state, [deed]) as NonNullable<ReturnType<typeof nearestErrand>>;
      const { x, y } = way.reduce<Point>(stepFrom, state.position);
      // Whatever can be done with words is searched or spoken to, and never just stepped on.
      const before = { ...state, position: { mapId: id, x, y, facing: facing as Direction } };
      outcomes(world, perform(world, before, { type: 'interact' }).state).forEach((next) => { add(next, name); });
    }
  }
  // Back from everywhere where the stairs can be reached, to everywhere from where that can be brought about.
  const good = new Set(open);
  for (const name of good) {
    (nodes.get(name) as Node).from.forEach((before) => good.add(before));
  }
  return { all: nodes.size, stuck: [...nodes.keys()].filter((name) => !good.has(name)) };
}

describe('the words of the Spire', () => {
  it.each(FLOORS)('lock nobody in who comes onto $id for the first time', (floor) => {
    const entrance = waysFrom(lookup(content.maps, floor.after, 'map')).find(({ mapId }) => mapId === floor.id);
    const { all, stuck } = explore(floor, [visitor(entrance as Position, floor.known, floor.known)]);
    expect(all).toBeGreaterThan(5);
    expect(stuck).toEqual([]);
  });

  it.each(FLOORS)('lock nobody in on $id, wherever they come from and wherever their words are', (floor) => {
    const entrances = entrancesOf(floor.id);
    expect(entrances.length).toBeGreaterThanOrEqual(2);
    const starts = entrances.flatMap((entrance) => subsets(WORDS).map((held) => visitor(entrance, WORDS, held)));
    expect(explore(floor, starts).stuck).toEqual([]);
  });

  it('would lock somebody in without the drawer', () => {
    const [, floor] = FLOORS as readonly [Floor, Floor];
    const [entrance] = content.scripts['one-up']?.flatMap((line) => (line.op === 'warp' ? [line.to] : [])) ?? [];
    const start = visitor(entrance as Position, WORDS, []);
    expect(explore(floor, [start]).stuck).toEqual([]);
    expect(explore(floor, [start], { ...content.scripts, 'lost-drawer': [] }).stuck.length).toBeGreaterThan(0);
  });
});
