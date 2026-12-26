import type Phaser from 'phaser';

import { Label, type TextTone } from './label';
import { THEME } from './theme';

/** Lets a number rise from a fighter and disappear. */
export function floatNumber(
  scene: Phaser.Scene,
  at: { readonly x: number; readonly y: number },
  text: string,
  tone: TextTone,
  isCalm: boolean,
): void {
  const label = new Label(scene, at.x, at.y, text, tone)
    .setFontSize(THEME.font.large)
    .setOrigin(0.5, 0.5)
    .setDepth(THEME.depth.float)
    .setDropShadow(1, 1, THEME.window.shade, 1);
  scene.tweens.add({
    targets: label,
    y: isCalm ? at.y : at.y - THEME.battle.rise,
    duration: THEME.time.float,
    ease: 'Cubic.easeOut',
    onComplete: () => {
      label.destroy();
    },
  });
}
