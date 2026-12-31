/** Parts of the golden ratio: numbers that never repeat a pattern the eye could find. */
const [AROUND, HASTE, LASTING] = [0.618034, 0.754878, 0.569841];
/** How fast the slowest one flies off, and how much faster the fastest one is, in pixels a second. */
const [SLOWEST, FASTER] = [70, 130];
/** How soon the air slows them down, and how much they fall. */
const AIR = 3;
const FALL = 110;
/** How long the first one glows, and how much longer the last one does, in seconds. */
const [SHORTEST, LONGER] = [0.7, 0.8];
/** From this share of its life on, a spark is small. */
const FADING = 0.55;

/** One spark as it should be drawn, seen from where it came from. */
export interface Spark {
  x: number;
  y: number;
  /** Its width and height in pixels. */
  size: 1 | 2;
  /** Whether it can be seen. */
  isLit: boolean;
  readonly angle: number;
  readonly speed: number;
  readonly life: number;
}

const part = (index: number, step: number): number => (index * step) % 1;

/** Sparks that have not flown yet. */
export function newSparks(count: number): readonly Spark[] {
  return Array.from({ length: count }, (_none, index): Spark => ({
    x: 0,
    y: 0,
    size: 2,
    isLit: false,
    angle: part(index, AROUND) * Math.PI * 2,
    speed: SLOWEST + part(index, HASTE) * FASTER,
    life: SHORTEST + part(index, LASTING) * LONGER,
  }));
}

/**
 * Moves the sparks to where they are some time after they have flown off. This happens in
 * every frame, so they stay the same ones.
 *
 * @param seconds How long they have been flying. With 0 they are nowhere.
 * @param haste How much faster than usual they fly.
 */
export function moveSparks(sparks: readonly Spark[], seconds: number, haste = 1): void {
  const way = (1 - Math.exp(-AIR * seconds)) / AIR;
  for (const spark of sparks) {
    const { angle, speed, life } = spark;
    spark.x = Math.round(Math.cos(angle) * speed * haste * way);
    spark.y = Math.round(Math.sin(angle) * speed * haste * way + (FALL * seconds * seconds) / 2);
    spark.size = seconds < life * FADING ? 2 : 1;
    spark.isLit = seconds > 0 && seconds < life;
  }
}
