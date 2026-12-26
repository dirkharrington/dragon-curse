import { PALETTE, type Colour } from '../../src/content/palette';

export { PALETTE, type Colour };

/** Colours of one material, from shadow to highlight. */
export type Ramp = readonly [Colour, ...Colour[]];

/** Every colour name, in the order their numbers are stored in a canvas. */
export const COLOURS = Object.keys(PALETTE) as readonly Colour[];

/** Ready-made materials. */
export const RAMPS = {
  leaf: ['leaf0', 'leaf1', 'leaf2', 'leaf3', 'leaf4'],
  pine: ['ink', 'leaf0', 'leaf1', 'leaf2'],
  wood: ['bark0', 'bark1', 'bark2', 'bark3', 'bark4'],
  stone: ['stone0', 'stone1', 'stone2', 'stone3', 'stone4'],
  fire: ['fire0', 'fire1', 'fire2', 'fire3', 'fire4'],
  sky: ['sky0', 'sky1', 'sky2', 'sky3'],
  plum: ['plum0', 'plum1', 'plum2'],
  straw: ['bark2', 'bark3', 'bark4', 'fire4'],
} as const satisfies Record<string, Ramp>;
