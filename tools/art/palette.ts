/** The 32 colours that every picture in the game is made of, dark to light in each family. */
export const PALETTE = {
  ink: '#1a1423',
  dusk: '#2e2440',
  leaf0: '#1d3a34',
  leaf1: '#2c5e3f',
  leaf2: '#4b8a3f',
  leaf3: '#84b84c',
  leaf4: '#cfe06a',
  bark0: '#3a2430',
  bark1: '#64403a',
  bark2: '#96613f',
  bark3: '#c8905a',
  bark4: '#ecc68c',
  stone0: '#3b4058',
  stone1: '#5c647f',
  stone2: '#8a94a8',
  stone3: '#bcc4cb',
  stone4: '#f2f0e6',
  fire0: '#5e1d34',
  fire1: '#a5303a',
  fire2: '#dc5a3c',
  fire3: '#f49a45',
  fire4: '#fcd867',
  sky0: '#22305f',
  sky1: '#30569f',
  sky2: '#4a93cc',
  sky3: '#8fd3e8',
  plum0: '#4b2b66',
  plum1: '#824694',
  plum2: '#c07ac0',
  skin0: '#a8624f',
  skin1: '#dd9a74',
  skin2: '#f6cfa6',
} as const;

/** The name of a colour in the palette. */
export type Colour = keyof typeof PALETTE;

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
