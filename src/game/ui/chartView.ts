import Phaser from 'phaser';

import type { Dot } from '../presenters/chart';
import type { SideView } from '../presenters/pages/page';
import type { Point } from '../../core/world/direction';
import { THEME } from './theme';

/** What Phaser calls the picture. There is only ever one. */
const TEXTURE = 'chart';

type ChartSide = Extract<SideView, { kind: 'map' }>;

/** A place from far away, with small pictures of what is marked. It takes its picture along when it goes. */
export class ChartView extends Phaser.GameObjects.Container {
  readonly #zoom: number;
  readonly #frame: Phaser.GameObjects.Image;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    rows: readonly (readonly Dot[])[],
    private readonly view: Pick<ChartSide, 'marks' | 'you'>,
  ) {
    super(scene, x, y);
    const [width, height] = [rows[0]?.length ?? 0, rows.length];
    const { room, zoom } = THEME.page.map;
    // Dots of the same size everywhere look like squares, and others would look torn.
    this.#zoom = Phaser.Math.Clamp(Math.floor(Math.min(room.width / width, room.height / height)), zoom.least, zoom.most);
    this.#paint(rows, width, height);
    const picture = new Phaser.GameObjects.Image(scene, 0, 0, TEXTURE).setScale(this.#zoom);
    const marks = this.view.marks.map((mark) => this.#place(`ui/map-${mark.picture}`, mark));
    this.#frame = this.#place('ui/map-frame', { x: 0, y: 0 }).setVisible(false);
    // The tip of it is where they stand.
    const you = view.you === null ? [] : [this.#place('ui/map-you', view.you).setOrigin(0.5, 1)];
    this.add([picture, ...marks, ...you, this.#frame]);
  }

  /** Puts the frame around a mark, or takes it away. */
  select(index: number | null): this {
    const mark = index === null ? undefined : this.view.marks[index];
    this.#frame.setVisible(mark !== undefined);
    if (mark !== undefined) {
      const { x, y } = this.#at(mark);
      this.#frame.setPosition(x, y);
    }
    return this;
  }

  override destroy(fromScene?: boolean): void {
    const { textures } = this.scene;
    super.destroy(fromScene);
    textures.remove(TEXTURE);
  }

  #paint(rows: readonly (readonly Dot[])[], width: number, height: number): void {
    const canvas = this.scene.textures.createCanvas(TEXTURE, width, height) as Phaser.Textures.CanvasTexture;
    const dots = canvas.context.createImageData(width, height);
    rows.flat().forEach((dot, index) => {
      const colour = dot ?? THEME.page.map.unseen;
      dots.data.set([colour >> 16, (colour >> 8) & 0xff, colour & 0xff, 0xff], index * 4);
    });
    canvas.context.putImageData(dots, 0, 0);
    canvas.refresh();
  }

  /** Where the middle of a square is. The picture hangs from its own middle. */
  #at({ x, y }: Point): Point {
    const { width, height } = this.scene.textures.getFrame(TEXTURE);
    return {
      x: Math.round((x + 1 / 2 - width / 2) * this.#zoom),
      y: Math.round((y + 1 / 2 - height / 2) * this.#zoom),
    };
  }

  #place(picture: string, square: Point): Phaser.GameObjects.Image {
    const { x, y } = this.#at(square);
    return new Phaser.GameObjects.Image(this.scene, x, y, 'sprites', picture);
  }
}
