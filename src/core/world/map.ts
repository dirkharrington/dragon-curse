import type { Condition } from '../state/conditions';
import type { Direction, Point } from './direction';

/** How a terrain is drawn: loose tiles, a shape with soft edges, or a wall. */
export type TerrainKind = 'plain' | 'blob' | 'wall';

/** One type of ground. */
export interface Terrain {
  readonly id: string;
  readonly kind: TerrainKind;
  readonly walkable: boolean;
  /** Whether a ship can sail here. */
  readonly sailable?: true;
  /** Whether nobody can stop here before something is in the way. */
  readonly slippery?: true;
}

/** Something that stands on the ground, such as a tree, a table or a house. */
export interface Prop {
  readonly id: string;
  /** Size of its base in tiles. The picture may be taller. */
  readonly width: number;
  readonly height: number;
  /** One row of the base per string: `#` blocks the way and `.` does not. */
  readonly solid: readonly string[];
  /** A counter lets you talk to whoever stands behind it. */
  readonly counter: boolean;
  /** Flat props, such as rugs, are always drawn under characters. */
  readonly flat: boolean;
}

/** A prop placed on a map, by the top left square of its base. */
export interface PlacedProp extends Point {
  readonly prop: string;
  readonly when: readonly Condition[];
}

/** A person or creature that can be spoken to. */
export interface Actor extends Point {
  readonly id: string;
  readonly sprite: string;
  readonly facing: Direction;
  readonly script: string;
  readonly when: readonly Condition[];
}

/** A place in the world: which map, which square and which way to look. */
export interface Position extends Point {
  readonly mapId: string;
  readonly facing: Direction;
}

/** A square that leads to another map. */
export interface Exit extends Point {
  readonly to: Position;
}

/** A square that runs a script, by stepping on it or by searching it. */
export interface Spot extends Point {
  readonly id: string;
  readonly on: 'touch' | 'search';
  readonly script: string;
  readonly when: readonly Condition[];
}

/** Something that falls from the sky. */
export type Weather = 'snow' | 'ash';

/** One area of the game, ready to be walked on. */
export interface WorldMap {
  readonly id: string;
  readonly name: string;
  readonly music: string;
  /** Other music for later in the story. The last one that fits counts. */
  readonly later: readonly { readonly music: string; readonly when: readonly Condition[] }[];
  /** How the party gets around. At sea the water is open, and the land is not. */
  readonly travel: 'foot' | 'ship';
  /** What falls from the sky here, if anything does. */
  readonly weather: Weather | null;
  readonly width: number;
  readonly height: number;
  /** The terrain of every square, row by row. */
  readonly terrain: readonly string[];
  readonly props: readonly PlacedProp[];
  readonly actors: readonly Actor[];
  readonly exits: readonly Exit[];
  readonly spots: readonly Spot[];
  /** Where wild creatures live: the area for each terrain that has any. */
  readonly zones: Readonly<Record<string, string>>;
}

/** Whether a square lies on the map. */
export function isInside(map: WorldMap, at: Point): boolean {
  return at.x >= 0 && at.y >= 0 && at.x < map.width && at.y < map.height;
}

/** The terrain of a square, or null outside the map. */
export function terrainAt(map: WorldMap, at: Point): string | null {
  return isInside(map, at) ? (map.terrain[at.y * map.width + at.x] ?? null) : null;
}
