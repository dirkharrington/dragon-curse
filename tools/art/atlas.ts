import { Canvas } from './canvas';

/** Where one picture lies on a sheet. */
export interface Frame {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** Many pictures packed onto one sheet. */
export interface Atlas {
  readonly canvas: Canvas;
  readonly frames: Readonly<Record<string, Frame>>;
}

const MARGIN = 1;

/** Packs pictures in rows, tallest first. The order never depends on the input order. */
export function packAtlas(pictures: Readonly<Record<string, Canvas>>, width: number): Atlas {
  const names = Object.keys(pictures).sort((a, b) => {
    const [first, second] = [pictures[a] as Canvas, pictures[b] as Canvas];
    return second.height - first.height || second.width - first.width || (a < b ? -1 : 1);
  });
  const frames: Record<string, Frame> = {};
  let x = 0;
  let y = 0;
  let rowHeight = 0;
  for (const name of names) {
    const { width: w, height: h } = pictures[name] as Canvas;
    if (w > width) {
      throw new Error(`"${name}" is ${w} wide and does not fit on a sheet of ${width}`);
    }
    if (x + w > width) {
      x = 0;
      y += rowHeight + MARGIN;
      rowHeight = 0;
    }
    frames[name] = { x, y, w, h };
    x += w + MARGIN;
    rowHeight = Math.max(rowHeight, h);
  }
  const canvas = new Canvas(width, y + rowHeight);
  for (const [name, frame] of Object.entries(frames)) {
    canvas.draw(pictures[name] as Canvas, frame.x, frame.y);
  }
  return { canvas, frames };
}

/** The description of a sheet in the format Phaser loads. */
export function atlasJson(atlas: Atlas, image: string): string {
  return JSON.stringify({
    frames: Object.fromEntries(
      Object.entries(atlas.frames).map(([name, { x, y, w, h }]) => [
        name,
        {
          frame: { x, y, w, h },
          rotated: false,
          trimmed: false,
          spriteSourceSize: { x: 0, y: 0, w, h },
          sourceSize: { w, h },
        },
      ]),
    ),
    meta: { image, scale: '1', size: { w: atlas.canvas.width, h: atlas.canvas.height } },
  });
}
