import { PALETTE, type Colour } from '../../content/palette';
import { VIEW } from '../presenters/view';

/** A palette colour as the number Phaser wants. */
const tint = (colour: Colour): number => Number.parseInt(PALETTE[colour].slice(1), 16);

/**
 * Every value that decides how the menus look. Screens take their colours,
 * sizes and distances from here and never write their own.
 */
export const THEME = {
  font: { key: 'font', size: 9, lineHeight: 12 },
  text: {
    normal: tint('stone4'),
    quiet: tint('stone2'),
    accent: tint('fire4'),
  },
  window: {
    fill: tint('dusk'),
    shade: tint('ink'),
    border: tint('bark4'),
    borderShade: tint('bark2'),
  },
  space: {
    /** From the edge of the screen to a window. */
    screen: 8,
    /** From the edge of a window to what is in it. */
    window: 9,
    /** Between two windows. */
    gap: 4,
    /** The column in front of a menu line where the cursor goes. */
    cursor: 12,
  },
  /** The least a menu window measures across, so that it does not look cramped. */
  menuWidth: { title: 92, pause: 110, settings: 176 },
  title: { logoY: 27, logoDrop: 60, menuX: 150, menuY: 176 },
  /** What lies in front of what. Things on the map use their lower edge instead. */
  depth: {
    ground: -20_000,
    flat: -10_000,
    /** Added to the lower edge: in a doorway, people stand in front of the house. */
    shadow: 0.4,
    person: 0.5,
    prompt: 20_000,
    hud: 30_000,
  },
  alpha: { shadow: 0.45 },
  /** In milliseconds. */
  time: { fade: 180, banner: 2200, bannerSlide: 220, logoDrop: 700, water: 420, bob: 220 },
} as const;

/** How wide a line in the dialogue box may be. Leaves room for the arrow in the corner. */
export const DIALOGUE_LINE_WIDTH = VIEW.width - (THEME.space.screen + THEME.space.window) * 2 - 8;
