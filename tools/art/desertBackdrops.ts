import { VIEW } from '../../src/game/presenters/view';
import { FLOOR, lit, onFloor, shade, smooth } from './backdropKit';
import { Canvas, dither, noise } from './canvas';
import type { Ramp } from './palette';

const { width, height } = VIEW;
const ROCK: Ramp = ['ink', 'dusk', 'bark0', 'stone0', 'bark1', 'stone1'];
const GROUND: Ramp = ['ink', 'bark0', 'bark0', 'bark1', 'bark2', 'bark3'];

/** A gallery of the mines: timber, lamps, and rails that go where one cannot see. */
const gallery = (isDeep: boolean): Canvas => {
  const lights = isDeep
    ? ([[192, 40, 150, 0.36], [40, 64, 120, 0.34], [346, 64, 120, 0.34], [192, 150, 220, 0.34]] as const)
    : ([[70, 34, 150, 0.6], [314, 34, 150, 0.6], [192, 150, 220, 0.34]] as const);
  const canvas = new Canvas(width, height).paint((x, y) => {
    const light = 0.1 + lit(x, y, lights);
    if (y < FLOOR) {
      // Rock, broken along slanting lines
      const slant = x * 0.34 + y * 0.9 + smooth(x / 26, y / 18, 600) * 22;
      const layer = Math.floor(slant / 11);
      const crack = slant % 11 < 1 || noise(Math.floor((x - y * 0.5) / 14), layer, 601) > 0.93;
      const vein = Math.abs(y - 58 - Math.sin(x / 23) * 10 - x * 0.03) < 1 + smooth(x / 9, 0, 602) * 1.6;
      if (vein && !crack) return dither(x, y) > 0.55 ? 'fire3' : 'fire1';
      return shade(ROCK, light + (noise(Math.floor((x - y * 0.5) / 14), layer, 603) - 0.5) * 0.2 - (crack ? 0.24 : 0), x, y);
    }
    const [u, v] = onFloor(x, y);
    return shade(GROUND, light * 0.94 + (smooth(u / 3, v / 4, 604) - 0.5) * 0.24 + (noise(x, y, 605) - 0.5) * 0.1, x, y);
  });
  if (isDeep) {
    // The wall behind the wall: pale stone, cut by people who had time
    canvas.paint((x, y, current) => {
      const edge = 118 + smooth(y / 9, 0, 610) * 16;
      if (y > FLOOR - 1 || x < edge || x > width - edge) return current;
      if (x < edge + 2 || x > width - edge - 2) return 'ink';
      const joint = y % 22 === 21 || (x + (Math.floor(y / 22) % 2) * 17) % 34 === 0;
      return shade(['bark1', 'bark2', 'bark3', 'bark4', 'stone4'], 0.3 + lit(x, y, lights) - (joint ? 0.3 : 0) + (noise(x >> 2, y >> 1, 611) - 0.5) * 0.1, x, y);
    });
    // Signs in rows, and a sun above them
    const signs = [['#.#', '.#.', '#.#'], ['##.', '..#', '##.'], ['#..', '###', '#..'], ['.#.', '#.#', '.#.'], ['###', '#..', '#..']];
    for (let row = 0; row < 4; row += 1) for (let column = 0; column < 17; column += 1) {
      if (row === 0 && column > 5 && column < 11) continue;
      canvas.letters(signs[Math.floor(noise(column, row, 612) * 5)] as string[], { '#': 'bark0' }, 142 + column * 6, 14 + row * 20);
    }
    canvas.ellipse(192, 18, 12, 12, 'fire3').ellipse(192, 18, 9, 9, 'fire4').ellipse(192, 18, 3, 3, 'fire2');
    for (let ray = 0; ray < 12; ray += 1) canvas.line(Math.round(192 + Math.cos(ray * 0.5236) * 14), Math.round(18 + Math.sin(ray * 0.5236) * 14), Math.round(192 + Math.cos(ray * 0.5236) * 19), Math.round(18 + Math.sin(ray * 0.5236) * 19), 'fire3');
  } else {
    // A tunnel in the middle, darker with every timber
    canvas.ellipse(192, FLOOR - 4, 46, 50, 'dusk').ellipse(192, FLOOR - 2, 38, 42, 'ink').rect(146, FLOOR, 92, 3, 'bark0');
    canvas.rect(140, 34, 104, 7, 'bark2').rect(140, 34, 104, 2, 'bark3').rect(140, 41, 104, 1, 'ink').rect(142, 41, 8, 50, 'bark2').rect(142, 41, 2, 50, 'bark3').rect(150, 41, 1, 50, 'ink').rect(234, 41, 8, 50, 'bark2').rect(234, 41, 2, 50, 'bark3').rect(242, 41, 1, 50, 'ink');
    canvas.rect(166, 56, 52, 4, 'bark0').rect(166, 60, 4, 28, 'bark0').rect(214, 60, 4, 28, 'bark0').rect(190, 66, 4, 5, 'fire1').set(191, 67, 'fire3');
  }
  // Rails, sleepers first, running towards us
  const railAt = (y: number, side: number): number => 192 + side * (7 + (y - FLOOR) * 0.62);
  canvas.paint((x, y, current) => {
    if (y < FLOOR + 1) return current;
    const [, v] = onFloor(x, y);
    const across = Math.abs(x + 0.5 - 192) / (7 + (y - FLOOR) * 0.62);
    if (v % 9 < 3.6 && across < 1.5) return across > 1.44 ? 'ink' : v % 9 < 0.8 ? 'bark3' : dither(x, y) > 0.6 ? 'bark1' : 'bark2';
    return current;
  });
  for (let y = FLOOR + 1; y < height; y += 1) {
    const thick = 1 + Math.floor((y - FLOOR) / 26);
    for (const side of [-1, 1]) canvas.rect(Math.round(railAt(y, side)) - thick, y, thick, 1, 'stone3').rect(Math.round(railAt(y, side)), y, thick, 1, 'stone1');
  }
  // Timbers at the sides, with a lamp on each
  for (const x of [58, 302]) {
    canvas.rect(x, 0, 13, FLOOR + 9, 'bark2').rect(x, 0, 4, FLOOR + 9, 'bark3').rect(x + 10, 0, 3, FLOOR + 9, 'bark1').rect(x - 1, 0, 1, FLOOR + 9, 'ink').rect(x + 13, 0, 1, FLOOR + 9, 'ink');
    canvas.paint((px, py, current) => (Math.hypot(px - x - 21, py - 34) < 24 && dither(px, py) > 0.44 + Math.hypot(px - x - 21, py - 34) / 38 ? 'fire3' : current));
    canvas.rect(x + 13, 20, 9, 2, 'stone0').rect(x + 20, 22, 1, 4, 'stone1').box(x + 15, 26, 11, 16, 'fire4', 'bark0').rect(x + 18, 31, 5, 10, 'stone4').rect(x + 19, 35, 3, 6, 'fire3').rect(x + 14, 42, 13, 3, 'bark2').rect(x + 14, 42, 13, 1, 'fire4');
  }
  return canvas;
};

/** Where battles are fought in the mines of Dunmarrow. */
export function buildDesertBackdrops(): Record<string, Canvas> {
  return { gallery: gallery(false), 'old-gallery': gallery(true) };
}
