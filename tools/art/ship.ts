import { Canvas } from './canvas';

/** The ship from the side, sailing to the left. */
const abeam = (frame: number): Canvas => {
  const lift = frame === 1 ? 1 : 0;
  const canvas = new Canvas(38, 38);
  const draw = new Canvas(38, 38);
  // Two masts with full sails, one behind the other
  for (const [x, top] of [[14, 3], [25, 6]] as const) {
    draw.rect(x, top, 1, 24, 'bark1');
    draw.polygon([[x - 5, top + 2], [x + 4, top + 2], [x + 2, top + 9], [x - 7, top + 9]], 'stone4').rect(x + 2, top + 3, 2, 5, 'stone3');
    draw.polygon([[x - 6, top + 11], [x + 4, top + 11], [x + 2, top + 19], [x - 8, top + 19]], 'stone4').rect(x + 1, top + 12, 2, 6, 'stone3');
  }
  draw.rect(14, 1, 5, 2, 'fire2').line(7, 24, 1, 20, 'bark2');
  draw.polygon([[4, 23], [34, 23], [31, 33], [9, 33]], 'bark2').rect(5, 23, 29, 1, 'bark4').rect(6, 26, 27, 1, 'stone4').rect(9, 30, 21, 1, 'bark1').rect(8, 24, 5, 1, 'bark3');
  canvas.draw(draw.outline('ink'), 0, lift);
  // The bow wave
  const foam = [[3, 10], [2, 12], [4, 9]][frame] as [number, number];
  return canvas.rect(6, 34, 26, 2, 'sky2').rect(foam[0], 34, foam[1], 1, 'stone4').rect(28, 35, 6, 1, 'sky3').rect(foam[0] + 2, 35, 5, 1, 'sky3');
};

/** The ship from behind, or from in front. */
const ahead = (isFront: boolean, frame: number): Canvas => {
  const lean = [0, 1, -1][frame] as number;
  const canvas = new Canvas(30, 40);
  const draw = new Canvas(30, 40).rect(14, 2, 2, 26, 'bark1');
  draw.polygon([[7, 5], [22, 5], [24, 13], [5, 13]], 'stone4').rect(19, 6, 3, 6, 'stone3').rect(7, 4, 16, 1, 'bark2');
  draw.polygon([[5, 15], [24, 15], [26, 25], [3, 25]], 'stone4').rect(21, 16, 3, 8, 'stone3').rect(5, 14, 20, 1, 'bark2');
  if (!isFront) draw.rect(12, 7, 1, 5, 'stone2').rect(17, 7, 1, 5, 'stone2').rect(11, 17, 1, 7, 'stone2').rect(18, 17, 1, 7, 'stone2');
  draw.rect(15, 0, 5, 2, 'fire2');
  draw.polygon(isFront ? [[6, 25], [23, 25], [20, 34], [15, 37], [9, 34]] : [[6, 25], [23, 25], [22, 35], [7, 35]], 'bark2').rect(6, 25, 18, 1, 'bark4');
  if (isFront) draw.rect(14, 26, 2, 10, 'bark3').rect(7, 28, 16, 1, 'stone4');
  else draw.rect(8, 27, 14, 4, 'sky0').rect(9, 28, 3, 2, 'fire4').rect(13, 28, 4, 2, 'fire4').rect(18, 28, 3, 2, 'fire4').rect(14, 32, 2, 4, 'bark0');
  canvas.draw(draw.outline('ink'), 0, 0);
  return canvas.rect(5 + lean, 36, 20, 1, 'stone4').rect(3 - lean, 37, 24, 1, 'sky3').rect(6 + lean, 38, 18, 1, 'sky2');
};

/** The ship at sea, in place of whoever is aboard: `ship/direction/frame`. */
export function buildShip(): Record<string, Canvas> {
  return Object.fromEntries(
    [0, 1, 2].flatMap((frame) => {
      const side = abeam(frame);
      return [
        [`ship/left/${frame}`, side],
        [`ship/right/${frame}`, side.mirrored()],
        [`ship/up/${frame}`, ahead(false, frame)],
        [`ship/down/${frame}`, ahead(true, frame)],
      ];
    }),
  );
}
