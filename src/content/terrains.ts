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
  // The world map
  { id: 'forest', letter: 'f', kind: 'blob', walkable: true },
  { id: 'hills', letter: 'n', kind: 'plain', walkable: true },
  { id: 'mountains', letter: 'A', kind: 'blob', walkable: false },
  // The capital and its castle
  { id: 'rampart', letter: 'W', kind: 'wall', walkable: false },
  { id: 'marble', letter: 'o', kind: 'plain', walkable: true },
  { id: 'carpet', letter: 'c', kind: 'blob', walkable: true },
  { id: 'castle-wall', letter: 'C', kind: 'wall', walkable: false },
  // A second row of wall underneath, for halls with a high ceiling
  { id: 'castle-panel', letter: 'K', kind: 'plain', walkable: false },
  { id: 'crypt-floor', letter: 'u', kind: 'plain', walkable: true },
  { id: 'crypt-wall', letter: 'U', kind: 'wall', walkable: false },
  // Thornwood, and the oldest tree in it
  { id: 'moss', letter: 'm', kind: 'plain', walkable: true },
  { id: 'trail', letter: 't', kind: 'blob', walkable: true },
  { id: 'brook', letter: 'b', kind: 'blob', walkable: false },
  { id: 'thicket', letter: 'F', kind: 'wall', walkable: false },
  { id: 'heartwood-floor', letter: 'r', kind: 'plain', walkable: true },
  { id: 'heartwood-wall', letter: 'X', kind: 'wall', walkable: false },
  { id: 'sap', letter: 's', kind: 'blob', walkable: false },
  // The coast, its harbour and the lighthouse
  { id: 'sand', letter: 'S', kind: 'blob', walkable: true },
  { id: 'sea', letter: 'w', kind: 'blob', walkable: false, sailable: true },
  { id: 'quay', letter: 'q', kind: 'blob', walkable: true },
  { id: 'cliff', letter: 'k', kind: 'wall', walkable: false },
  { id: 'slate', letter: 'l', kind: 'plain', walkable: true },
  { id: 'tower-wall', letter: 'T', kind: 'wall', walkable: false },
  // Dunmarrow, the city that counts, and its mines
  { id: 'dust', letter: 'd', kind: 'plain', walkable: true },
  { id: 'paving', letter: 'p', kind: 'blob', walkable: true },
  { id: 'mesa', letter: 'y', kind: 'wall', walkable: false },
  { id: 'clay-wall', letter: 'M', kind: 'wall', walkable: false },
  { id: 'mosaic', letter: 'i', kind: 'plain', walkable: true },
  { id: 'mine-floor', letter: 'g', kind: 'plain', walkable: true },
  { id: 'mine-wall', letter: 'G', kind: 'wall', walkable: false },
  { id: 'rails', letter: 'x', kind: 'blob', walkable: true },
  { id: 'chasm', letter: 'V', kind: 'blob', walkable: false },
  // The desert, and the temple under it
  { id: 'long-sand', letter: 'a', kind: 'plain', walkable: true },
  { id: 'dune', letter: 'D', kind: 'wall', walkable: false },
  { id: 'glass-sea', letter: 'z', kind: 'blob', walkable: true },
  { id: 'glass-dune', letter: 'Z', kind: 'wall', walkable: false },
  { id: 'oasis-grass', letter: 'O', kind: 'blob', walkable: true },
  { id: 'temple-floor', letter: 'e', kind: 'plain', walkable: true },
  { id: 'temple-wall', letter: 'E', kind: 'wall', walkable: false },
  { id: 'sand-drift', letter: 'v', kind: 'blob', walkable: true },
  // The north: snow, ice that holds nobody's foot, and a sea with ice on it
  { id: 'snow', letter: 'j', kind: 'plain', walkable: true },
  { id: 'snow-path', letter: 'h', kind: 'blob', walkable: true },
  { id: 'drift', letter: 'Q', kind: 'blob', walkable: true },
  { id: 'ice', letter: 'I', kind: 'blob', walkable: true, slippery: true },
  { id: 'ice-floor', letter: 'J', kind: 'plain', walkable: true },
  { id: 'ice-wall', letter: 'N', kind: 'wall', walkable: false },
  { id: 'snow-cliff', letter: 'P', kind: 'wall', walkable: false },
  { id: 'pack-ice', letter: 'L', kind: 'plain', walkable: false },
  { id: 'cold-sea', letter: '1', kind: 'blob', walkable: false, sailable: true },
  // Ashen Peak, outside and inside
  { id: 'ash', letter: 'Y', kind: 'plain', walkable: true },
  { id: 'ash-fall', letter: '7', kind: 'blob', walkable: true },
  { id: 'cinder-path', letter: '6', kind: 'blob', walkable: true },
  { id: 'lava', letter: '2', kind: 'blob', walkable: false },
  { id: 'basalt-wall', letter: '3', kind: 'wall', walkable: false },
  { id: 'keeper-floor', letter: '4', kind: 'plain', walkable: true },
  { id: 'felt', letter: '8', kind: 'blob', walkable: true },
  { id: 'keeper-wall', letter: '5', kind: 'wall', walkable: false },
  // The moor, and the Spire on it
  { id: 'moor', letter: '0', kind: 'plain', walkable: true },
  { id: 'moor-path', letter: '9', kind: 'blob', walkable: true },
  { id: 'spire-floor', letter: '$', kind: 'plain', walkable: true },
  { id: 'spire-rug', letter: '@', kind: 'blob', walkable: true },
  { id: 'spire-wall', letter: '&', kind: 'wall', walkable: false },
  // Where somebody has taken the word away
  { id: 'nothing', letter: '*', kind: 'blob', walkable: false },
  { id: 'spire-roof', letter: '+', kind: 'plain', walkable: true },
  // Inside a book
  { id: 'page', letter: '{', kind: 'blob', walkable: true },
  { id: 'page-fold', letter: '|', kind: 'plain', walkable: true },
  // The First Forge
  { id: 'forge-floor', letter: '(', kind: 'plain', walkable: true },
  { id: 'forge-grate', letter: '[', kind: 'blob', walkable: true },
  { id: 'forge-wall', letter: ')', kind: 'wall', walkable: false },
  { id: 'void', letter: ' ', kind: 'plain', walkable: false },
];
