/** How large the buttons for touch screens are. */
export const TOUCH_SIZES = ['small', 'normal', 'large', 'very large'] as const;

/** One of the sizes. */
export type TouchSize = (typeof TOUCH_SIZES)[number];

/** Which side the arrows are on. The round buttons are on the other one. */
export const TOUCH_SIDES = ['left', 'right'] as const;

/** One of the two sides. */
export type TouchSide = (typeof TOUCH_SIDES)[number];

/** How much can be seen through the buttons. */
export const SEE_THROUGH = ['off', 'a little', 'a lot'] as const;

/** One of the three. */
export type SeeThrough = (typeof SEE_THROUGH)[number];

/** Where the buttons are while the device is held sideways: beside the picture, or over it. */
export const SIDEWAYS = ['beside', 'over'] as const;

/** One of the two. */
export type Sideways = (typeof SIDEWAYS)[number];

/** What somebody has chosen about the buttons. */
export interface TouchLook {
  readonly size: TouchSize;
  readonly arrows: TouchSide;
  readonly seeThrough: SeeThrough;
  readonly sideways: Sideways;
}

/** The buttons that stay together, so that a thumb can slide from one to the next. */
export const TOUCH_GROUPS = ['arrows', 'round'] as const;

/** One of the two groups: the four arrows, or the two round buttons. */
export type TouchGroup = (typeof TOUCH_GROUPS)[number];

/** How a device can be held. */
export const HOLDS = ['upright', 'sideways'] as const;

/** One of the two ways. */
export type Hold = (typeof HOLDS)[number];

/**
 * How far a group is on its way across the screen and down, from 0 to 1. Across
 * begins at the side of the arrows, so that everything changes sides together.
 */
export type Place = readonly [across: number, down: number];

/** Where somebody has moved the groups. Whatever is missing is where it always was. */
export type TouchPlaces = Readonly<Record<Hold, Readonly<Partial<Record<TouchGroup, Place>>>>>;

/** Nothing has been moved. */
export const USUAL_PLACES: TouchPlaces = { upright: {}, sideways: {} };

/** How wide and how high something is, in pixels. */
export interface Room {
  readonly width: number;
  readonly height: number;
}

/** Something on the screen. */
export interface Box extends Room {
  readonly x: number;
  readonly y: number;
}

/** The measures of the buttons, in pixels. */
export interface TouchMeasures {
  /** The side of the square that the arrows stand in, three in a row. */
  readonly arrows: number;
  /** How wide a round button is. */
  readonly round: number;
  /** Whether the round buttons stand above each other because there is no room for them side by side. */
  readonly isStacked: boolean;
}

/** A thumb needs at least this much of a button. */
const LEAST = 44;
const SCALES: Readonly<Record<TouchSize, number>> = { small: 0.8, normal: 1, large: 1.25, 'very large': 1.5 };
/** The distances in `style.css`: around the buttons, between the round ones, and between the two groups. */
const AROUND = 32;
const BETWEEN = 14;
const APART = 8;
/** How far a group that was moved stays from the edge of the screen. */
const EDGE = 8;

/** How a screen is held, the way a style sheet sees it. */
export const holdOf = ({ width, height }: Room): Hold => (height >= width ? 'upright' : 'sideways');

/** The normal measures, as they are in `style.css`. A test compares the two. */
export const usualMeasures = (screen: Room): Omit<TouchMeasures, 'isStacked'> =>
  holdOf(screen) === 'sideways' || screen.width < 360 ? { arrows: 138, round: 62 } : { arrows: 168, round: 72 };

/** How high the place for large text has to be at least while the device is held upright. The same as in `style.css`. */
const wordsHeight = ({ width }: Room): number => Math.max(22, Math.min(36, width * 0.065)) * 1.35 * 3 + 28;

/** How much larger the buttons can be on a screen before something else has too little room. */
function mostScale({ width, height }: Room, isLarge: boolean, isStacked: boolean): number {
  const { arrows, round } = usualMeasures({ width, height });
  if (holdOf({ width, height }) === 'sideways') {
    // Half of the screen stays for the picture.
    return Math.min((width / 2 - AROUND) / (arrows + round), (height - AROUND) / arrows);
  }
  // The picture is as wide as the screen, and stays so.
  const below = height - (width * 9) / 16 - (isLarge ? wordsHeight({ width, height }) : 0) - AROUND;
  const across = width - AROUND - APART;
  return Math.min(
    isStacked ? across / (arrows + round) : (across - BETWEEN) / (arrows + round * 2),
    // The arrows are always higher than two round buttons above each other.
    below / arrows,
  );
}

/**
 * How large the buttons are on a screen, or null if they are as they always were.
 *
 * @param isLarge Whether there is large text, which needs its place as well.
 */
export function measure(size: TouchSize, screen: Room, isLarge: boolean): TouchMeasures | null {
  if (size === 'normal') {
    return null;
  }
  const usual = usualMeasures(screen);
  const wanted = SCALES[size];
  const sideBySide = mostScale(screen, isLarge, false);
  const stacked = mostScale(screen, isLarge, true);
  // Side by side is what everybody knows. They only stand above each other if that makes them larger.
  const isStacked = holdOf(screen) === 'upright' && wanted > Math.max(1, sideBySide) && stacked > Math.max(1, sideBySide);
  const scale = Math.min(wanted, Math.max(1, isStacked ? stacked : sideBySide));
  return {
    arrows: Math.max(LEAST * 3, Math.floor(usual.arrows * scale)),
    round: Math.max(LEAST, Math.floor(usual.round * scale)),
    isStacked,
  };
}

/** Whether two things on the screen do not touch each other. */
export const areApart = (one: Box, other: Box): boolean =>
  one.x + one.width <= other.x ||
  other.x + other.width <= one.x ||
  one.y + one.height <= other.y ||
  other.y + other.height <= one.y;

const along = (from: number, room: number): number => Math.min(1, Math.max(0, (from - EDGE) / Math.max(1, room)));
const free = (whole: number, part: number): number => Math.max(0, whole - part - EDGE * 2);
/** Seen from the side of the arrows. The same way back. */
const mirrored = (across: number, arrows: TouchSide): number => (arrows === 'left' ? across : 1 - across);

/** The place of a group that lies somewhere on a screen, or as near to there as it can be. */
export function placeOf(box: Box, screen: Room, arrows: TouchSide): Place {
  const across = along(box.x, free(screen.width, box.width));
  return [mirrored(across, arrows), along(box.y, free(screen.height, box.height))];
}

/** Where a group lies on a screen if it has a place of its own. */
export function boxAt([across, down]: Place, group: Room, screen: Room, arrows: TouchSide): Box {
  return {
    x: Math.round(EDGE + mirrored(across, arrows) * free(screen.width, group.width)),
    y: Math.round(EDGE + down * free(screen.height, group.height)),
    width: group.width,
    height: group.height,
  };
}

/** Both groups on the screen. */
export type TouchBoxes = Readonly<Record<TouchGroup, Box>>;

/** What `settle` has to know about the screen. */
export interface TouchScreen extends Room {
  /** Where the groups are if nobody has moved them. */
  readonly usual: TouchBoxes;
  /** Where large text stands, if there is any. */
  readonly words: Box | null;
}

/**
 * Where the groups lie. A place that somebody has chosen on another screen, or
 * without large text, may not do here. Then the group is where it always was.
 */
export function settle(screen: TouchScreen, places: TouchPlaces, arrows: TouchSide): TouchBoxes {
  const { usual, words } = screen;
  const chosen = places[holdOf(screen)];
  const boxOf = (group: TouchGroup): Box => {
    const place = chosen[group];
    const box = place === undefined ? usual[group] : boxAt(place, usual[group], screen, arrows);
    return words === null || areApart(box, words) ? box : usual[group];
  };
  const boxes = { arrows: boxOf('arrows'), round: boxOf('round') };
  return areApart(boxes.arrows, boxes.round) ? boxes : usual;
}

/** The places after somebody has dropped a group, or null if it cannot stay there. */
export function drop(
  screen: TouchScreen,
  places: TouchPlaces,
  arrows: TouchSide,
  group: TouchGroup,
  box: Box,
): TouchPlaces | null {
  const hold = holdOf(screen);
  const place = placeOf(box, screen, arrows);
  const there = boxAt(place, box, screen, arrows);
  const other = group === 'arrows' ? 'round' : 'arrows';
  const otherBox = settle(screen, places, arrows)[other];
  if (!areApart(there, otherBox) || (screen.words !== null && !areApart(there, screen.words))) {
    return null;
  }
  // If the other one had to go back, it stays there. It would jump away now that its old place is free.
  const kept = otherBox === screen.usual[other] ? {} : { [other]: places[hold][other] };
  return { ...places, [hold]: { ...kept, [group]: place } };
}

const isPart = (value: unknown): value is number => typeof value === 'number' && value >= 0 && value <= 1;

/** Reads stored places. Anything missing or damaged is where it always was. */
export function readPlaces(text: string | null): TouchPlaces {
  let stored: unknown = null;
  try {
    stored = JSON.parse(text ?? 'null');
  } catch {
    // Damaged places are not worth stopping the game for.
  }
  const found = (stored ?? {}) as Partial<Record<Hold, Partial<Record<TouchGroup, unknown>> | null>>;
  const read = (hold: Hold): TouchPlaces[Hold] =>
    Object.fromEntries(
      TOUCH_GROUPS.flatMap((group) => {
        const place = found[hold]?.[group];
        return Array.isArray(place) && place.length === 2 && place.every(isPart) ? [[group, place]] : [];
      }),
    );
  return { upright: read('upright'), sideways: read('sideways') };
}

/** Whether a group has a place of its own, held one way or the other. */
export const hasMoved = (places: TouchPlaces): boolean =>
  HOLDS.some((hold) => TOUCH_GROUPS.some((group) => places[hold][group] !== undefined));
