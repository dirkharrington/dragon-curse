import { PALETTE, type Colour } from '../../content/palette';
import { isCrowded } from '../presenters/party';
import { VIEW } from '../presenters/view';

/** A palette colour as the number Phaser wants. */
const tint = (colour: Colour): number => Number.parseInt(PALETTE[colour].slice(1), 16);

/**
 * Every value that decides how the menus look. Screens take their colours,
 * sizes and distances from here and never write their own.
 */
export const THEME = {
  /**
   * `large` is for numbers that have to be seen at a glance, with a dark `edge` around them.
   */
  font: { key: 'font', size: 9, large: 18, lineHeight: 12, edge: 2 },
  text: {
    normal: tint('stone4'),
    quiet: tint('stone2'),
    accent: tint('fire4'),
    better: tint('leaf4'),
    worse: tint('fire3'),
    cold: tint('sky3'),
  },
  gauge: {
    height: 2,
    back: tint('ink'),
    /** Health, from plenty to hardly any. */
    hp: [tint('leaf3'), tint('fire4'), tint('fire2')],
    mp: tint('sky2'),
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
  /** The arrow that says there is more to read: how far from the corner, and the room it takes from a line. */
  more: { right: 10, bottom: 9, room: 8 },
  /** The least a menu window measures across, so that it does not look cramped. */
  menuWidth: { title: 92, battle: 86, question: 200 },
  /** Where everything goes on a page of the menu. */
  page: {
    bar: { x: 8, y: 8, width: 368, height: 23 },
    list: { x: 8, y: 35, width: 182, height: 116 },
    side: { x: 194, y: 35, width: 182, height: 116 },
    detail: { x: 8, y: 155, width: 368, height: 53 },
    /**
     * With a map at the side, its window reaches down to the lower edge, and the detail is as
     * wide as the list. `room` is the most that the picture may take, and `zoom` how large a dot is.
     */
    map: {
      side: { x: 194, y: 35, width: 182, height: 173 },
      room: { width: 164, height: 140 },
      zoom: { least: 2, most: 6 },
      unseen: tint('ink'),
    },
    /** Between the title and the tabs, and from tab to tab. */
    tabGap: 12,
    /** From one hero to the next, with two lines for each, and the same when there are four. */
    heroHeight: 32,
    crowdedHeight: 25,
    /** From one column of a small table to the next. */
    column: 60,
    /**
     * The places for the letters of a word, from one to the next. A letter hangs above the
     * line of its place, and a high note that much higher than a low one.
     */
    word: { spacing: 23, line: 17, bottom: 14, lift: 3, rise: 36 },
  },
  battle: {
    message: { x: 8, y: 8, width: 368 },
    /** The lower edge of the windows at the bottom. */
    bottom: 208,
    /** Where the feet of the enemies are. Tall ones stand further in front, below the message. */
    floor: 135,
    ceiling: 48,
    /** The room for all enemies next to each other, and the gap between them. */
    room: 364,
    gap: 12,
    /**
     * `name` and `ailments` are the room for the name and for the words about what is wrong.
     * `numberAt` is how far behind the magic the middle of a floating number is. Four heroes
     * stand closer together, or their window would reach up to the feet of the enemies. So
     * that their numbers do not touch, every second one floats further `aside`.
     */
    party: {
      x: 98,
      width: 278,
      heroHeight: 16,
      crowdedHeight: 14,
      name: 36,
      hpGauge: 60,
      mpGauge: 58,
      ailments: 86,
      numberAt: 22,
      aside: 40,
    },
    /** How many lines of skills and items fit above the party, and how many orders beside it. */
    lines: 5,
    orders: 7,
    /** How far an enemy leaps when it attacks, shakes when it is hit, and hovers above the ground. */
    leap: 7,
    shake: 4,
    flight: 14,
    /** How far a number floats up, from an enemy and from a hero, who must not be mistaken for the one above. */
    rise: { foes: 14, party: 5 },
  },
  award: {
    /** What an award looks like before it is won. */
    shape: tint('stone2'),
    /** The sign that says it was won: from its edge to what is in it, and from the picture to the words. */
    sign: { space: 6, gap: 8 },
    /** The rays, the ring and the sparks have the colour of its frame, and a brighter one. */
    glow: {
      story: [tint('sky2'), tint('sky3')],
      finding: [tint('leaf3'), tint('leaf4')],
      skill: [tint('fire2'), tint('fire3')],
      nonsense: [tint('plum1'), tint('plum2')],
    },
    light: tint('stone4'),
    gold: tint('fire4'),
    /** How many rays there are, and how long each of their layers is. Where they lie above each other, it is brighter. */
    rays: { count: 12, layers: [1, 0.72, 0.46] },
    glint: { width: 5, alpha: 0.5 },
    /**
     * How far everything reaches, on the map and on the whole screen. `alpha` is how strong
     * the rays are, `dot` how much larger than usual the sparks are, and `haste` how much
     * faster they fly.
     */
    small: { rays: 78, alpha: 0.3, ring: 90, line: 3, sparks: 24, dot: 1, haste: 1.3 },
    big: { rays: 250, alpha: 0.2, ring: 220, line: 5, sparks: 60, dot: 2, haste: 1.9 },
    /**
     * The big show: how dark the map behind it is, where the middle of the pictures is, and
     * where the lines below them are. Behind those it becomes darker still, in steps from
     * `bandY` on. A picture that lands shakes the screen by `shake` for so many milliseconds.
     * They come from `fall` above their place, and a few of them are larger than many.
     */
    stage: {
      veil: 0.84,
      bandY: 112,
      band: [0.2, 0.4, 0.55, 0.7],
      bandStep: 4,
      shake: { by: 3, ms: 110 },
      fall: 150,
      few: { y: 76, scale: 2, gap: 8, perRow: 4, rows: 1 },
      many: { y: 76, scale: 1, gap: 1, perRow: 9, rows: 2 },
      nameY: 128,
      aboutY: 156,
      totalY: 190,
      width: 344,
    },
  },
  /** The last note stands at `noteY`, and the others above it. The keys of both devices together stay below the logo. */
  title: { logoY: 27, logoDrop: 60, menuX: 150, menuY: 170, noteX: 376, noteY: 198, keysWidth: 176, keysLetters: 120 },
  /** The two lines on the card between chapters. */
  chapter: { numberY: 84, nameY: 100 },
  /** The title of a screen of credits, its lines, how far apart and how wide they are, and where the party walks. */
  credits: { titleY: 34, linesY: 70, lineGap: 18, width: 270, partyY: 190, partyGap: 24 },
  /** What lies in front of what. Things on the map use their lower edge instead. */
  depth: {
    ground: -20_000,
    flat: -10_000,
    /** Added to the lower edge: in a doorway, people stand in front of the house. */
    shadow: 0.4,
    /** The hero stands in front of the companions when they pass each other. */
    follower: 0.45,
    person: 0.5,
    weather: 19_000,
    prompt: 20_000,
    hud: 30_000,
    float: 40_000,
  },
  /** What falls from the sky: how it looks, and how far it falls and drifts in a second. */
  weather: {
    // Every flake has a dark side, or it would be lost above ground of its own colour.
    snow: { colours: [tint('stone4'), tint('stone4'), tint('stone3')], shade: tint('sky2'), fall: 26, drift: 9 },
    ash: { colours: [tint('stone1'), tint('stone2'), tint('fire2')], shade: tint('ink'), fall: 14, drift: 16 },
  },
  /** How dark shadows are, and what lies behind a page or behind a question on it. */
  alpha: { shadow: 0.45, veil: 0.92, dim: 0.6 },
  /** In milliseconds. */
  time: {
    fade: 180,
    banner: 2200,
    bannerSlide: 220,
    logoDrop: 700,
    chapter: 500,
    /** From one step to the next, for people who walk on the spot. */
    stride: 180,
    water: 420,
    bob: 220,
    /** Half of the time that something which blinks takes for a round. */
    blink: 400,
    look: 90,
    float: 650,
  },
} as const;

/** How far it is from one hero to the next, when so many of them have to fit. */
export const heroSpacing = (
  { heroHeight, crowdedHeight }: { readonly heroHeight: number; readonly crowdedHeight: number },
  count: number,
): number => (isCrowded(count) ? crowdedHeight : heroHeight);

/** Whether something that blinks can be seen at a moment. */
export const isLit = (now: number): boolean => now % (THEME.time.blink * 2) < THEME.time.blink;

/** How wide a line in the dialogue box may be. Leaves room for the arrow in the corner. */
export const DIALOGUE_LINE_WIDTH = VIEW.width - (THEME.space.screen + THEME.space.window) * 2 - THEME.more.room;
