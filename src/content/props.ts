import type { Prop } from '../core/world/map';

/** A prop, with the letter that stands for it in a map file if it has one. */
export interface PropEntry extends Prop {
  readonly letter?: string;
  /** Belongs on water. Everything else must stand on ground. */
  readonly floats?: true;
}

const SOLID = { width: 1, height: 1, solid: ['#'], counter: false, flat: false } as const;
const OPEN = { width: 1, height: 1, solid: ['.'], counter: false, flat: true } as const;

export const PROPS: readonly PropEntry[] = [
  // Outdoors
  { ...SOLID, id: 'oak', letter: 'T', width: 2, solid: ['##'] },
  { ...SOLID, id: 'pine', letter: 'P' },
  { ...SOLID, id: 'bush', letter: 'b' },
  { ...SOLID, id: 'fence', letter: '=' },
  { ...SOLID, id: 'fence-post', letter: '|' },
  { ...SOLID, id: 'signpost', letter: 'S' },
  { ...SOLID, id: 'lamp-post', letter: 'L' },
  { ...SOLID, id: 'barrel', letter: 'o' },
  { ...SOLID, id: 'crate', letter: 'x' },
  { ...SOLID, id: 'hay', letter: 'h' },
  { ...SOLID, id: 'rock', letter: 'r' },
  { ...SOLID, id: 'well', width: 2, height: 2, solid: ['##', '##'] },
  { ...SOLID, id: 'market-stall', width: 3, height: 2, solid: ['#.#', '###'], counter: true },
  { ...SOLID, id: 'cart', width: 2, height: 1, solid: ['##'] },
  { ...SOLID, id: 'cinders' },
  { ...OPEN, id: 'flowers-red', letter: 'f' },
  { ...OPEN, id: 'flowers-blue', letter: 'g' },
  { ...OPEN, id: 'tall-grass', letter: 't' },
  { ...OPEN, id: 'cabbage', letter: 'c' },
  { ...OPEN, id: 'wheat', letter: 'w' },
  { ...OPEN, id: 'lily', letter: 'l', floats: true },

  // Buildings. The gap in the bottom row is the door.
  { ...SOLID, id: 'smithy', width: 7, height: 4, solid: ['#######', '#######', '#######', '##.####'] },
  { ...SOLID, id: 'inn', width: 7, height: 4, solid: ['#######', '#######', '#######', '###.###'] },
  { ...SOLID, id: 'cottage', width: 5, height: 3, solid: ['#####', '#####', '##.##'] },
  { ...SOLID, id: 'cottage-blue', width: 5, height: 3, solid: ['#####', '#####', '##.##'] },
  { ...SOLID, id: 'mill', width: 5, height: 3, solid: ['#####', '#####', '##.##'] },
  { ...SOLID, id: 'gatehouse', width: 5, height: 2, solid: ['##.##', '##.##'] },

  // Indoors
  { ...SOLID, id: 'anvil', letter: 'a' },
  { ...SOLID, id: 'forge-fire', width: 3, height: 2, solid: ['###', '###'] },
  { ...SOLID, id: 'quench-tub', letter: 'q' },
  { ...SOLID, id: 'weapon-rack', width: 2, height: 1, solid: ['##'] },
  { ...SOLID, id: 'bookshelf', width: 2, height: 1, solid: ['##'] },
  { ...SOLID, id: 'cupboard', letter: 'k' },
  { ...SOLID, id: 'table', width: 2, height: 1, solid: ['##'] },
  { ...SOLID, id: 'stool', letter: 's' },
  { ...SOLID, id: 'bed', width: 1, height: 2, solid: ['#', '#'] },
  { ...SOLID, id: 'counter', letter: 'C', counter: true },
  { ...SOLID, id: 'hearth', width: 2, height: 1, solid: ['##'] },
  { ...SOLID, id: 'plant', letter: 'p' },
  { ...SOLID, id: 'chest' },
  { ...SOLID, id: 'chest-open' },
  { ...OPEN, id: 'rug', width: 3, height: 2, solid: ['...', '...'] },
  { ...OPEN, id: 'doormat', letter: 'm' },
  { ...SOLID, id: 'millstones', width: 3, height: 2, solid: ['###', '###'] },
  { ...SOLID, id: 'flour-sack', letter: 'F' },
  { ...SOLID, id: 'hatch' },

  // Underground
  { ...OPEN, id: 'hole' },
  { ...OPEN, id: 'ladder' },
  { ...SOLID, id: 'cracked-bricks' },
  { ...SOLID, id: 'standing-stone', letter: 'M' },
  { ...SOLID, id: 'stalagmite', letter: 'i' },
  { ...SOLID, id: 'shrine' },
  { ...SOLID, id: 'gnawbrand-asleep', width: 5, height: 2, solid: ['#####', '#####'] },
  { ...OPEN, id: 'bones', letter: 'n' },
  { ...OPEN, id: 'mushrooms', letter: 'u' },
  { ...OPEN, id: 'straw', letter: 'z' },
];
