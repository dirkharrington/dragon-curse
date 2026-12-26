import type { Prop } from '../core/world/map';

/** A prop, with the letter that stands for it in a map file if it has one. */
export interface PropEntry extends Prop {
  readonly letter?: string;
  /** Belongs on water. Everything else must stand on ground. */
  readonly floats?: true;
  /** Hangs on a wall. */
  readonly hangs?: true;
}

const SOLID = { width: 1, height: 1, solid: ['#'], counter: false, flat: false } as const;
const OPEN = { width: 1, height: 1, solid: ['.'], counter: false, flat: true } as const;
const HANGING = { width: 1, height: 1, solid: ['#'], counter: false, flat: true, hangs: true } as const;

/** The base of a building: solid all over, but for the door in the bottom row. */
const building = (width: number, height: number, door: number): Pick<Prop, 'width' | 'height' | 'solid'> => ({
  width,
  height,
  solid: Array.from({ length: height }, (_row, y) =>
    y < height - 1 ? '#'.repeat(width) : `${'#'.repeat(door)}.${'#'.repeat(width - door - 1)}`,
  ),
});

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

  // The world map
  { ...SOLID, id: 'great-peak', width: 3, height: 1, solid: ['###'] },
  { ...SOLID, id: 'village-far', ...building(3, 2, 1) },
  { ...SOLID, id: 'capital-far', ...building(5, 3, 2) },
  { ...SOLID, id: 'burned-bridge', width: 3, height: 1, solid: ['###'], flat: true },
  { ...OPEN, id: 'mended-bridge', width: 3, height: 1, solid: ['...'] },
  { ...SOLID, id: 'charred-tree' },
  { ...SOLID, id: 'scarecrow' },
  { ...SOLID, id: 'goose' },
  { ...SOLID, id: 'nest' },
  { ...SOLID, id: 'nest-ember' },
  { ...OPEN, id: 'grave-flowers' },
  { ...SOLID, id: 'milestone' },

  // The capital
  { ...SOLID, id: 'castle', ...building(17, 5, 8) },
  { ...SOLID, id: 'armoury', ...building(7, 4, 3) },
  { ...SOLID, id: 'apothecary', ...building(5, 4, 1) },
  { ...SOLID, id: 'lion-inn', ...building(7, 4, 2) },
  { ...SOLID, id: 'ember-house', ...building(5, 3, 2) },
  { ...SOLID, id: 'town-house', ...building(5, 4, 2) },
  { ...SOLID, id: 'town-house-red', ...building(5, 4, 2) },
  { ...SOLID, id: 'fountain', width: 3, height: 2, solid: ['###', '###'] },
  { ...SOLID, id: 'bunting', width: 5, height: 1, solid: ['#...#'] },
  { ...SOLID, id: 'statue' },
  { ...SOLID, id: 'hedge', letter: 'H' },
  { ...SOLID, id: 'flower-tub', letter: 'v' },
  { ...SOLID, id: 'bench', width: 2, height: 1, solid: ['##'] },

  // The castle
  { ...SOLID, id: 'pillar', letter: 'I' },
  { ...SOLID, id: 'pillar-broken' },
  { ...SOLID, id: 'pillar-crypt', letter: 'D' },
  { ...SOLID, id: 'throne', width: 2, height: 1, solid: ['##'] },
  { ...HANGING, id: 'stained-glass', letter: 'G' },
  { ...HANGING, id: 'banner', letter: 'B' },
  { ...HANGING, id: 'torch', letter: 'j' },
  { ...HANGING, id: 'torch-blue', letter: 'J' },
  { ...HANGING, id: 'niche', letter: 'N' },
  { ...SOLID, id: 'candelabra', letter: 'Y' },
  { ...SOLID, id: 'king-stone' },
  { ...SOLID, id: 'rubble', width: 2, height: 1, solid: ['##'] },
  { ...SOLID, id: 'fallen-beam', width: 3, height: 1, solid: ['###'] },
  { ...OPEN, id: 'scorch', width: 4, height: 3, solid: ['....', '....', '....'] },
  { ...OPEN, id: 'skylight', width: 5, height: 4, solid: ['.....', '.....', '.....', '.....'] },
  { ...SOLID, id: 'feast-table', width: 3, height: 1, solid: ['###'] },
  { ...SOLID, id: 'lectern', letter: 'e' },
  { ...SOLID, id: 'book-pile', letter: 'K' },
  { ...SOLID, id: 'armour-stand', letter: 'A' },
  { ...SOLID, id: 'potion-shelf', width: 2, height: 1, solid: ['##'] },
  { ...SOLID, id: 'cauldron' },
  { ...SOLID, id: 'ember-case', width: 2, height: 1, solid: ['##'] },
  { ...SOLID, id: 'desk', width: 2, height: 1, solid: ['##'] },
  { ...SOLID, id: 'cindermaw-landed', width: 6, height: 3, solid: ['######', '######', '######'] },

  // The Undercroft
  { ...SOLID, id: 'sarcophagus', width: 2, height: 1, solid: ['##'] },
  { ...OPEN, id: 'dawn-steel' },
  { ...SOLID, id: 'portcullis' },
  { ...SOLID, id: 'lever' },
  { ...SOLID, id: 'lever-pulled' },
  { ...OPEN, id: 'cobweb', letter: 'y' },
  { ...OPEN, id: 'stairs-down' },
  { ...OPEN, id: 'stairs-up' },

  // Thornwood
  { ...SOLID, id: 'wood-inn', ...building(7, 4, 3) },
  { ...SOLID, id: 'wood-inn-named', ...building(7, 4, 3) },
  { ...SOLID, id: 'wood-smithy', ...building(7, 4, 2) },
  { ...SOLID, id: 'wood-smithy-named', ...building(7, 4, 2) },
  { ...SOLID, id: 'wood-hut', ...building(5, 3, 2) },
  { ...SOLID, id: 'great-oak', ...building(11, 4, 5) },
  { ...SOLID, id: 'stump', letter: 'U' },
  { ...SOLID, id: 'stump-warm' },
  { ...SOLID, id: 'log', letter: 'O', width: 2, solid: ['##'] },
  { ...OPEN, id: 'fern', letter: 'd' },
  { ...SOLID, id: 'glowcap', letter: 'W' },
  { ...SOLID, id: 'mossy-stone' },
  { ...SOLID, id: 'bare-stone' },
  { ...SOLID, id: 'sunflowers' },
  { ...SOLID, id: 'sunflower-odd' },
  { ...OPEN, id: 'wood-lily' },
  { ...SOLID, id: 'name-lamp' },
  { ...SOLID, id: 'name-lamp-lit' },
  { ...SOLID, id: 'thorns', letter: 'X' },
  { ...SOLID, id: 'bramble-asleep', width: 5, height: 2, solid: ['#####', '#####'] },
  { ...SOLID, id: 'bramble-at-rest', width: 5, height: 2, solid: ['#####', '#####'] },
  { ...SOLID, id: 'lost-heap', width: 3, height: 2, solid: ['###', '###'] },
  { ...SOLID, id: 'inn-board' },
  { ...SOLID, id: 'note-post' },
  { ...SOLID, id: 'signpost-blank' },
  { ...SOLID, id: 'hollow-bark' },
  { ...HANGING, id: 'names-worn', letter: 'V' },
  { ...HANGING, id: 'names-bright' },
  { ...HANGING, id: 'herbs', letter: 'E' },
];
