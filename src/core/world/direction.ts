/** The four ways a character can face. */
export const DIRECTIONS = ['up', 'down', 'left', 'right'] as const;

/** One of the four ways a character can face. */
export type Direction = (typeof DIRECTIONS)[number];

/** A square on a map, counted in tiles from the top left. */
export interface Point {
  readonly x: number;
  readonly y: number;
}

const STEPS: Readonly<Record<Direction, Point>> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

const OPPOSITES: Readonly<Record<Direction, Direction>> = {
  up: 'down',
  down: 'up',
  left: 'right',
  right: 'left',
};

/** The square next to `from` in the given direction. */
export function stepFrom(from: Point, direction: Direction): Point {
  const step = STEPS[direction];
  return { x: from.x + step.x, y: from.y + step.y };
}

/** The direction that looks back at the given one. */
export function opposite(direction: Direction): Direction {
  return OPPOSITES[direction];
}

/** The direction in which another square lies. Of two that would do, up and down come first. */
export function directionTo(from: Point, to: Point): Direction {
  if (from.y !== to.y) {
    return to.y < from.y ? 'up' : 'down';
  }
  return to.x < from.x ? 'left' : 'right';
}
