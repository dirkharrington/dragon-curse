import Phaser from 'phaser';

import type { FramedPicture } from '../presenters/pages/page';
import { THEME } from './theme';

/** The picture of an award in its frame, or only its shape as long as nobody has won it. */
export class AwardPicture extends Phaser.GameObjects.Container {
  constructor(scene: Phaser.Scene, x: number, y: number, { pictureId, frameId, isShape }: FramedPicture) {
    super(scene, x, y);
    const frame = new Phaser.GameObjects.Image(scene, 0, 0, 'sprites', frameId).setOrigin(0, 0);
    const picture = new Phaser.GameObjects.Image(scene, 0, 0, 'sprites', pictureId).setOrigin(0, 0);
    picture.setPosition((frame.width - picture.width) / 2, (frame.height - picture.height) / 2);
    if (isShape) {
      picture.setTint(THEME.award.shape).setTintMode(Phaser.TintModes.FILL);
    }
    this.add([frame, picture]);
    this.setSize(frame.width, frame.height);
  }
}
