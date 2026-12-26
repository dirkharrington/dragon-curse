import type { Terrain } from '../core/world/map';

/** A terrain, with the letter that stands for it in a map file. */
export interface TerrainEntry extends Terrain {
  readonly letter: string;
}

export const TERRAINS: readonly TerrainEntry[] = [
  { id: 'grass', letter: ',', kind: 'plain', walkable: true },
  { id: 'meadow', letter: '"', kind: 'plain', walkable: true },
  { id: 'path', letter: '=', kind: 'blob', walkable: true },
  { id: 'cobble', letter: ':', kind: 'blob', walkable: true },
  { id: 'soil', letter: '%', kind: 'blob', walkable: true },
  { id: 'water', letter: '~', kind: 'blob', walkable: false },
  { id: 'planks', letter: '_', kind: 'plain', walkable: true },
  { id: 'flagstone', letter: '-', kind: 'plain', walkable: true },
  { id: 'bridge', letter: 'H', kind: 'plain', walkable: true },
  { id: 'wall', letter: '#', kind: 'wall', walkable: false },
  { id: 'brick-wall', letter: 'B', kind: 'wall', walkable: false },
  { id: 'earth', letter: '.', kind: 'plain', walkable: true },
  { id: 'rock-wall', letter: 'R', kind: 'wall', walkable: false },
  { id: 'void', letter: ' ', kind: 'plain', walkable: false },
];
