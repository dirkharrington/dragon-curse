import type Phaser from 'phaser';

import { wrap, type FontWidths } from '../presenters/text';
import { Label, type TextTone } from './label';
import { THEME } from './theme';

/**
 * Lines of text below each other, broken where they reach the given width.
 * Returns the labels, for a window to hold.
 */
export function textBlock(
  scene: Phaser.Scene,
  widths: FontWidths,
  text: string,
  at: { readonly x: number; readonly y: number; readonly width: number },
  tone: TextTone = 'normal',
): readonly Label[] {
  return wrap(text, widths, at.width).map(
    (line, index) => new Label(scene, at.x, at.y + index * THEME.font.lineHeight, line, tone),
  );
}
