import Phaser from 'phaser';

import type { Award } from '../../core/awards/awards';
import type { Point } from '../../core/world/direction';
import { openPicture, wonPicture } from '../presenters/awards';
import type { AwardShow, MedalLook } from '../presenters/awardShow';
import { moveSparks, newSparks, type Spark } from '../presenters/sparks';
import { AwardPicture } from './awardPicture';
import { THEME } from './theme';

/** One award: its shape, and above it the picture in its colours. */
interface Medal {
  /** Where its middle belongs. */
  readonly at: Point;
  readonly shape: AwardPicture;
  readonly won: AwardPicture;
}

/** Where the pictures of a show are, and how large. */
interface Places {
  /** The middle of each picture. */
  readonly at: readonly Point[];
  readonly scale: number;
  /** From how far above it falls. */
  readonly fall: number;
}

/** What lies in the middle between the smallest and the largest of several numbers. */
const midway = (numbers: readonly number[]): number => (Math.min(...numbers) + Math.max(...numbers)) / 2;

/** How a line of light that leans to one side moves on from row to row. */
const LEAN = 0.5;

/**
 * Draws an award being won. What there is to see at a moment comes from the show. The
 * parts belong in front of each other in this order: `back`, a window if there is one,
 * `pictures`, and `front`.
 */
export class AwardFigure {
  /** The rays and the ring. */
  readonly back: Phaser.GameObjects.Graphics;
  readonly pictures: readonly AwardPicture[];
  /** The light, the glint and the sparks. */
  readonly front: Phaser.GameObjects.Graphics;
  readonly #medals: readonly Medal[];
  readonly #sparks: readonly Spark[];
  readonly #colours: readonly number[];
  readonly #reach;
  /** Where the rays come from. */
  readonly #middle: Point;

  constructor(
    scene: Phaser.Scene,
    private readonly show: AwardShow,
    awards: readonly Award[],
    private readonly places: Places,
    isBig: boolean,
  ) {
    this.back = new Phaser.GameObjects.Graphics(scene);
    this.front = new Phaser.GameObjects.Graphics(scene);
    this.#medals = places.at.map((at, index) => {
      const award = awards[index] as Award;
      return {
        at,
        shape: new AwardPicture(scene, 0, 0, openPicture(award)),
        won: new AwardPicture(scene, 0, 0, wonPicture(award)),
      };
    });
    this.pictures = this.#medals.flatMap(({ shape, won }) => [shape, won]);
    this.#reach = THEME.award[isBig ? 'big' : 'small'];
    this.#sparks = newSparks(this.#reach.sparks);
    const { glow, light, gold } = THEME.award;
    const kinds = new Set(awards.map(({ kind }) => kind));
    this.#colours = [gold, light, ...[...kinds].flatMap((kind) => glow[kind])];
    this.#middle = { x: midway(places.at.map(({ x }) => x)), y: midway(places.at.map(({ y }) => y)) };
    this.draw();
  }

  /** Shows the moment that the show has come to. */
  draw(): void {
    this.back.clear();
    this.front.clear();
    this.#drawRays();
    this.#drawRing();
    for (let index = 0; index < this.#medals.length; index += 1) {
      this.#drawMedal(this.#medals[index] as Medal, this.show.look.medals[index] as MedalLook);
    }
    this.#drawSparks();
  }

  #drawRays(): void {
    const { rays, turn } = this.show.look;
    const { count, layers } = THEME.award.rays;
    const { x, y } = this.#middle;
    const wide = Math.PI / count / 2;
    if (rays === 0) {
      return;
    }
    for (let ray = 0; ray < count; ray += 1) {
      const angle = turn + (ray * Math.PI * 2) / count;
      this.back.fillStyle(this.#colours[2 + (ray % (this.#colours.length - 2))] as number, this.#reach.alpha);
      for (const layer of layers) {
        const far = this.#reach.rays * rays * layer;
        this.back.fillTriangle(
          x,
          y,
          x + Math.cos(angle - wide) * far,
          y + Math.sin(angle - wide) * far,
          x + Math.cos(angle + wide) * far,
          y + Math.sin(angle + wide) * far,
        );
      }
    }
  }

  #drawRing(): void {
    const { ring } = this.show.look;
    if (ring > 0) {
      this.back
        .lineStyle(this.#reach.line, THEME.award.light, 1 - ring)
        .strokeCircle(this.#middle.x, this.#middle.y, this.#reach.ring * (1 - (1 - ring) ** 2));
    }
  }

  #drawMedal({ at, shape, won }: Medal, { height, aside, width, colour, light }: MedalLook): void {
    const { scale, fall } = this.places;
    const wide = won.width * scale * width;
    const high = won.height * scale;
    const left = Math.round(at.x + aside * scale - wide / 2);
    const top = Math.round(at.y - high / 2 - height * fall);
    shape.setPosition(left, top).setScale(scale * width, scale).setVisible(colour < 1);
    won.setPosition(left, top).setScale(scale * width, scale).setAlpha(colour).setVisible(colour > 0);
    if (light > 0) {
      this.front.fillStyle(THEME.award.light, light).fillRect(left, top, wide, high);
    }
    this.#drawGlint(left, top, wide, high);
  }

  /** A line of light that runs across a picture, one row of dots below the other. */
  #drawGlint(left: number, top: number, wide: number, high: number): void {
    const { glint } = this.show.look;
    if (glint === 0) {
      return;
    }
    const { width, alpha } = THEME.award.glint;
    this.front.fillStyle(THEME.award.light, alpha);
    const from = left + Math.round(glint * (wide + high * LEAN + width) - width);
    for (let row = 0; row < high; row += 1) {
      const start = Math.max(left, from - Math.floor(row * LEAN));
      const end = Math.min(left + wide, from - Math.floor(row * LEAN) + width);
      if (end > start) {
        this.front.fillRect(start, top + row, end - start, 1);
      }
    }
  }

  #drawSparks(): void {
    const { sparks } = this.show.look;
    if (sparks === 0) {
      return;
    }
    moveSparks(this.#sparks, sparks, this.#reach.haste);
    for (let index = 0; index < this.#sparks.length; index += 1) {
      const { x, y, size, isLit } = this.#sparks[index] as Spark;
      if (isLit) {
        const { at } = this.#medals[index % this.#medals.length] as Medal;
        const dot = size + this.#reach.dot;
        this.front
          .fillStyle(this.#colours[index % this.#colours.length] as number)
          .fillRect(Math.round(at.x) + x, Math.round(at.y) + y, dot, dot);
      }
    }
  }
}
