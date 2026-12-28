import { perform } from '../../src/core/engine';
import { meets } from '../../src/core/state/conditions';
import { lookup } from '../../src/core/state/lookup';
import { isFree, type GameState } from '../../src/core/state/state';
import { stepFrom, type Direction } from '../../src/core/world/direction';
import type { Position } from '../../src/core/world/map';
import type { GameContent } from '../../src/content/types';
import { nearestErrand, type Errand } from '../../tools/play/way';

/** Everything that can come of using something, one state for every answer. */
export function outcomes(world: GameContent, state: GameState): readonly GameState[] {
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

/** A part of the world that somebody could be locked in. */
export interface Ground {
  /** Its maps. Their doors lead to one another, and nobody leaves them. */
  readonly maps: readonly string[];
  /** The people and things that open and close its ways. All of them are searched or spoken to. */
  readonly deeds: readonly string[];
  /** Whether somebody has got to where they want to be, going by the state and by what is within their reach. */
  readonly isThere: (state: GameState, within: readonly string[]) => boolean;
}

/** Where somebody stands who has done an errand, through as many doors as it takes. */
const standAfter = ({ maps }: GameContent, from: Position, { way, facing }: Errand): Position => {
  const { mapId, x, y } = way.reduce<Pick<Position, 'mapId' | 'x' | 'y'>>((at, direction) => {
    const next = stepFrom(at, direction);
    const door = lookup(maps, at.mapId, 'map').exits.find((exit) => exit.x === next.x && exit.y === next.y);
    return door === undefined ? { mapId: at.mapId, ...next } : door.to;
  }, from);
  return { mapId, x, y, facing: facing as Direction };
};

/** The world with only the doors that stay within some of its maps. */
const closedOff = (content: GameContent, ids: readonly string[]): GameContent => ({
  ...content,
  maps: {
    ...content.maps,
    ...Object.fromEntries(
      ids.map((id) => {
        const map = lookup(content.maps, id, 'map');
        return [id, { ...map, exits: map.exits.filter(({ to }) => ids.includes(to.mapId)) }];
      }),
    ),
  },
});

/** Somewhere that somebody can get to, and from where. */
interface Node {
  readonly name: string;
  readonly state: GameState;
  readonly within: readonly string[];
  readonly from: Set<string>;
}

/** Tells how many ways there are to leave a place behind, and from which of them nothing leads any further. */
export function explore(
  content: GameContent,
  { maps, deeds, isThere }: Ground,
  starts: readonly GameState[],
): { readonly all: number; readonly stuck: readonly string[] } {
  const world = closedOff(content, maps);
  const nodes = new Map<string, Node>();
  const queue = new Set<Node>();
  const good = new Set<string>();
  const add = (state: GameState, from: string | null): void => {
    const within = deeds.filter((deed) => nearestErrand(world, state, [deed]) !== null);
    const name = [...Object.keys(state.flags).filter((flag) => state.flags[flag]).sort(), '|', ...within].join(' ');
    const known = nodes.get(name);
    const node = known ?? { name, state, within, from: new Set() };
    if (from !== null) {
      node.from.add(from);
    }
    if (known === undefined) {
      nodes.set(name, node);
      if (isThere(state, within)) {
        good.add(name);
      } else {
        queue.add(node);
      }
    }
  };

  starts.forEach((start) => { add(start, null); });
  for (const { name, state, within } of queue) {
    for (const deed of within) {
      const position = standAfter(world, state.position, nearestErrand(world, state, [deed]) as Errand);
      outcomes(world, perform(world, { ...state, position }, { type: 'interact' }).state).forEach((next) => { add(next, name); });
    }
  }
  // Back from everywhere where somebody is there, to everywhere from where that can be brought about.
  for (const name of good) {
    (nodes.get(name) as Node).from.forEach((before) => good.add(before));
  }
  return { all: nodes.size, stuck: [...nodes.keys()].filter((name) => !good.has(name)) };
}
