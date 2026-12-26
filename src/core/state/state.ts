import type { Bag, Item } from '../items/bag';
import { createRng, type RngState } from '../rng/rng';
import type { Script, ScriptRun } from '../script/instructions';
import type { Position, Prop, Terrain, WorldMap } from '../world/map';
import type { Flags } from './conditions';

/** Everything that changes while playing. Plain data, so that it can be saved. */
export interface GameState {
  readonly heroName: string;
  readonly rng: RngState;
  readonly position: Position;
  readonly flags: Flags;
  readonly bag: Bag;
  readonly steps: number;
  /** The script that is running, if any. Walking waits until it ends. */
  readonly script: ScriptRun | null;
}

/** Everything that was written in advance: maps, scripts, items and so on. */
export interface Content {
  readonly start: Position;
  /** The script that opens a new game. */
  readonly opening: string;
  readonly terrains: Readonly<Record<string, Terrain>>;
  readonly props: Readonly<Record<string, Prop>>;
  readonly items: Readonly<Record<string, Item>>;
  readonly maps: Readonly<Record<string, WorldMap>>;
  readonly scripts: Readonly<Record<string, Script>>;
}

/** Looks up an entry that has to exist, and says which one is missing if not. */
export function lookup<T>(table: Readonly<Record<string, T>>, id: string, what: string): T {
  const found = Object.hasOwn(table, id) ? table[id] : undefined;
  if (found === undefined) {
    throw new Error(`There is no ${what} called "${id}"`);
  }
  return found;
}

/** The state at the start of a new game. */
export function newGame(content: Content, seed: number, heroName: string): GameState {
  return {
    heroName,
    rng: createRng(seed),
    position: content.start,
    flags: {},
    bag: {},
    steps: 0,
    script: null,
  };
}
