import { blobIndex, neighbourMask, variantAt } from '../../core/world/autotile';
import type { Point } from '../../core/world/direction';
import { terrainAt, type TerrainKind, type WorldMap } from '../../core/world/map';

/** Where the pictures of one terrain lie on the tile sheet. */
export interface TileRun {
  readonly kind: TerrainKind;
  /** The first tile of the terrain. */
  readonly first: number;
  /** How many tiles make up one moment. */
  readonly count: number;
  /** How many moments the terrain is animated in. */
  readonly frames: number;
}

/** Where every terrain lies on the tile sheet. */
export type TileSheet = Readonly<Record<string, TileRun>>;

/** A square of the map that moves, such as water. */
export interface AnimatedTile extends Point {
  readonly tiles: readonly number[];
}

/** The pictures that make up the ground of a map. */
export interface GroundPlan {
  /** One tile number for every square, row by row. */
  readonly rows: readonly (readonly number[])[];
  readonly animated: readonly AnimatedTile[];
}

const JOINED: Readonly<Record<string, readonly string[]>> = {
  // The river runs on underneath a bridge, and a road runs up to it.
  water: ['water', 'bridge'],
  path: ['path', 'cobble', 'bridge'],
  // Streets run right up to the foot of the town wall.
  cobble: ['cobble', 'path', 'rampart', 'quay'],
  // The sea washes the piles of a pier and the foot of a cliff.
  sea: ['sea', 'quay', 'cliff'],
  quay: ['quay', 'cobble', 'sand'],
  // The streets of Dunmarrow run right up to its walls.
  paving: ['paving', 'rampart'],
  // Only grass grows out over the sand.
  sand: ['sand', 'sea', 'quay', 'cliff', 'cobble', 'path', 'tower-wall'],
};

/** Tells of the squares around whether a terrain goes on there. */
const joinsWith = (map: WorldMap, terrain: string) => {
  const family = JOINED[terrain] ?? [terrain];
  return (point: Point): boolean => {
    // Beyond the edge, the map goes on as it is.
    const other = terrainAt(map, point);
    return other === null || family.includes(other);
  };
};

/** Whether a wall ends below a square, so that its front can be seen there. */
export function showsFront(map: WorldMap, at: Point): boolean {
  return !joinsWith(map, terrainAt(map, at) as string)({ x: at.x, y: at.y + 1 });
}

const tileNumber = (map: WorldMap, sheet: TileSheet, at: Point): number => {
  const terrain = terrainAt(map, at) as string;
  const run = sheet[terrain];
  if (run === undefined) {
    throw new Error(`The tile sheet has no "${terrain}"`);
  }
  const belongs = joinsWith(map, terrain);
  switch (run.kind) {
    case 'plain':
      return run.first + variantAt(at, run.count);
    case 'blob':
      return run.first + blobIndex(neighbourMask(at, belongs));
    case 'wall':
      return showsFront(map, at)
        ? run.first
        : run.first + 1 + blobIndex(neighbourMask(at, belongs));
  }
};

/** Chooses a picture for every square of a map. */
export function planGround(map: WorldMap, sheet: TileSheet): GroundPlan {
  const animated: AnimatedTile[] = [];
  const rows = Array.from({ length: map.height }, (_row, y) =>
    Array.from({ length: map.width }, (_column, x) => {
      const tile = tileNumber(map, sheet, { x, y });
      const run = sheet[terrainAt(map, { x, y }) as string] as TileRun;
      if (run.frames > 1) {
        animated.push({
          x,
          y,
          tiles: Array.from({ length: run.frames }, (_frame, index) => tile + index * run.count),
        });
      }
      return tile;
    }),
  );
  return { rows, animated };
}
