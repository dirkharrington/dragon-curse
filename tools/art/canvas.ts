import { COLOURS, type Colour } from './palette';

const CLEAR = 255;
const NUMBER_OF = new Map(COLOURS.map((colour, index) => [colour, index]));

/** Thresholds that spread two colours evenly over a 4x4 square. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5] as const;

/** A number from 0 up to 1 that is always the same for a pixel. */
export function noise(x: number, y: number, seed = 0): number {
  let value = Math.imul(x | 0, 0x27d4eb2d) ^ Math.imul(y | 0, 0x165667b1) ^ Math.imul(seed + 1, 0x9e3779b1);
  value = Math.imul(value ^ (value >>> 15), 0x85ebca6b);
  value = Math.imul(value ^ (value >>> 13), 0xc2b2ae35);
  return ((value ^ (value >>> 16)) >>> 0) / 0x1_0000_0000;
}

/** The dither threshold of a pixel, from 0 up to 1. */
export function dither(x: number, y: number): number {
  return ((BAYER[(y & 3) * 4 + (x & 3)] as number) + 0.5) / 16;
}

/** A picture that can only hold colours of the palette. */
export class Canvas {
  readonly #pixels: Uint8Array;

  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    this.#pixels = new Uint8Array(width * height).fill(CLEAR);
  }

  /** The colour of a pixel, or null where nothing was drawn. */
  get(x: number, y: number): Colour | null {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) {
      return null;
    }
    return COLOURS[this.#pixels[y * this.width + x] as number] ?? null;
  }

  /** Colours a pixel. Null clears it. Pixels outside are ignored. */
  set(x: number, y: number, colour: Colour | null): this {
    if (x >= 0 && y >= 0 && x < this.width && y < this.height) {
      this.#pixels[y * this.width + x] =
        colour === null ? CLEAR : (NUMBER_OF.get(colour) as number);
    }
    return this;
  }

  /** Fills a rectangle. */
  rect(x: number, y: number, width: number, height: number, colour: Colour | null): this {
    for (let row = y; row < y + height; row += 1) {
      for (let column = x; column < x + width; column += 1) {
        this.set(column, row, colour);
      }
    }
    return this;
  }

  /** Fills a rectangle and draws a one pixel border around its inside. */
  box(x: number, y: number, width: number, height: number, fill: Colour, border: Colour): this {
    return this.rect(x, y, width, height, border).rect(x + 1, y + 1, width - 2, height - 2, fill);
  }

  /** Fills an ellipse around a centre. */
  ellipse(cx: number, cy: number, rx: number, ry: number, colour: Colour | null): this {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y += 1) {
      for (let x = Math.floor(cx - rx); x <= cx + rx; x += 1) {
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) {
          this.set(x, y, colour);
        }
      }
    }
    return this;
  }

  /** Draws a line one pixel wide, or a gap as wide as that. */
  line(x0: number, y0: number, x1: number, y1: number, colour: Colour | null): this {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let step = 0; step <= steps; step += 1) {
      const t = step / steps;
      this.set(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), colour);
    }
    return this;
  }

  /** Fills a shape given by its corners. */
  polygon(corners: readonly (readonly [number, number])[], colour: Colour | null): this {
    const [across, down] = [corners.map(([x]) => x), corners.map(([, y]) => y)];
    for (let y = Math.floor(Math.min(...down)); y < Math.max(...down); y += 1) {
      for (let x = Math.floor(Math.min(...across)); x < Math.max(...across); x += 1) {
        if (insidePolygon(corners, x + 0.5, y + 0.5)) {
          this.set(x, y, colour);
        }
      }
    }
    return this;
  }

  /** Works out every pixel again from its place and what is there now. */
  paint(colourOf: (x: number, y: number, current: Colour | null) => Colour | null): this {
    for (let y = 0; y < this.height; y += 1) {
      for (let x = 0; x < this.width; x += 1) {
        this.set(x, y, colourOf(x, y, this.get(x, y)));
      }
    }
    return this;
  }

  /** Draws another picture on top. */
  draw(source: Canvas, x: number, y: number): this {
    // By number instead of by name, because this is done for every pixel of the game, and more than once.
    for (let row = Math.max(0, -y); row < Math.min(source.height, this.height - y); row += 1) {
      for (let column = Math.max(0, -x); column < Math.min(source.width, this.width - x); column += 1) {
        const pixel = source.#pixels[row * source.width + column] as number;
        if (pixel !== CLEAR) {
          this.#pixels[(y + row) * this.width + x + column] = pixel;
        }
      }
    }
    return this;
  }

  /** Draws rows of letters, each standing for a colour. Unknown letters are skipped. */
  letters(
    rows: readonly string[],
    key: Readonly<Record<string, Colour | undefined>>,
    x = 0,
    y = 0,
  ): this {
    rows.forEach((row, dy) => {
      Array.from(row).forEach((letter, dx) => {
        const colour = key[letter];
        if (colour !== undefined) {
          this.set(x + dx, y + dy, colour);
        }
      });
    });
    return this;
  }

  /** Surrounds everything drawn so far with a line. The canvas needs a free edge. */
  outline(colour: Colour): this {
    const before = this.copy();
    return this.paint(
      (x, y, current) =>
        current ??
        ((before.get(x - 1, y) ?? before.get(x + 1, y) ?? before.get(x, y - 1) ?? before.get(x, y + 1)) === null
          ? null
          : colour),
    );
  }

  /** A copy of this picture. */
  copy(): Canvas {
    return new Canvas(this.width, this.height).draw(this, 0, 0);
  }

  /** A copy seen in a mirror. */
  mirrored(): Canvas {
    return new Canvas(this.width, this.height).paint((x, y) => this.get(this.width - 1 - x, y));
  }

  /** A part of this picture. */
  cut(x: number, y: number, width: number, height: number): Canvas {
    return new Canvas(width, height).paint((dx, dy) => this.get(x + dx, y + dy));
  }

  /** A copy twice as large, with stair steps smoothed into slopes. */
  doubled(): Canvas {
    return new Canvas(this.width * 2, this.height * 2).paint((x, y) => {
      const cx = x >> 1;
      const cy = y >> 1;
      const beside = this.get(cx + (x & 1 ? 1 : -1), cy);
      const above = this.get(cx, cy + (y & 1 ? 1 : -1));
      const otherSide = this.get(cx + (x & 1 ? -1 : 1), cy);
      const below = this.get(cx, cy + (y & 1 ? -1 : 1));
      return beside === above && beside !== below && above !== otherSide ? beside : this.get(cx, cy);
    });
  }
}

/** Whether a point lies inside a shape given by its corners. */
export function insidePolygon(
  corners: readonly (readonly [number, number])[],
  x: number,
  y: number,
): boolean {
  let inside = false;
  corners.forEach(([ax, ay], index) => {
    const [bx, by] = corners[(index + 1) % corners.length] as readonly [number, number];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) {
      inside = !inside;
    }
  });
  return inside;
}
