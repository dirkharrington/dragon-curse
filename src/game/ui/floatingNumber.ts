import Phaser from 'phaser';

import { Label, type TextTone } from './label';
import { THEME } from './theme';

/**
 * The number is written in the dark all around itself first, so that it can be read on a
 * pale creature as well.
 */
const EDGE = [-THEME.font.edge, 0, THEME.font.edge];
const OUTLINE = EDGE.flatMap((x) => EDGE.map((y) => [x, y] as const)).filter(([x, y]) => x !== 0 || y !== 0);

/**
 * Lets a number rise from a fighter and disappear.
 *
 * @param rise How far it goes up. It stays where it is with 0.
 */
export function floatNumber(
  scene: Phaser.Scene,
  at: { readonly x: number; readonly y: number },
  text: string,
  tone: TextTone,
  rise: number,
): void {
  const letters = (x: number, y: number): Label =>
    new Label(scene, x, y, text, tone).setFontSize(THEME.font.large).setOrigin(0.5, 0.5);
  const number = new Phaser.GameObjects.Container(scene, at.x, at.y, [
    ...OUTLINE.map(([x, y]) => letters(x, y).setTint(THEME.window.shade)),
    letters(0, 0),
  ]).setDepth(THEME.depth.float);
  scene.add.existing(number);
  scene.tweens.add({
    targets: number,
    y: at.y - rise,
    duration: THEME.time.float,
    ease: 'Cubic.easeOut',
    onComplete: () => {
      number.destroy();
    },
  });
}
