import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

import { expect, test, type Page } from '@playwright/test';

import type { GameState } from '../../src/core/state/state';
import { kept } from '../helpers/spire';
import { content, Player } from './player';

// These tests count things instead of measuring time, because no two computers are equally fast.

const PROGRAM = new URL('../../dist/assets', import.meta.url).pathname;
const MOST_PROGRAM_BYTES = 740_000;
const MOST_PICTURE_BYTES = 15_000_000;
/** How long to look, in milliseconds. */
const LOOK_MS = 1000;

/** What the page has done with the graphics card. */
interface Work {
  /** How many pictures were drawn. */
  pictures: number;
  /** How many bytes of pictures are in its memory. */
  readonly bytes: number;
}

/** Counts the pictures that are drawn, and what lies in the memory of the graphics card. */
const watchCard = (page: Page): Promise<unknown> =>
  page.addInitScript(() => {
    const sizes = new Map<unknown, number>();
    let last: unknown = null;
    const work = {
      pictures: 0,
      get bytes(): number {
        return [...sizes.values()].reduce((sum, size) => sum + size, 0);
      },
    };
    Object.assign(window, { work });
    type Prototype = Record<string, (this: WebGLRenderingContext, ...given: unknown[]) => unknown>;
    for (const { prototype } of [WebGLRenderingContext, WebGL2RenderingContext]) {
      const watched = prototype as unknown as Prototype;
      const watch = (name: string, see: (gl: WebGLRenderingContext, given: unknown[]) => void): void => {
        const known = watched[name] as Prototype[string];
        watched[name] = function (...given) {
          see(this, given);
          return known.apply(this, given);
        };
      };
      for (const name of ['drawArrays', 'drawElements']) {
        watch(name, () => {
          // The time stands still until a picture is finished.
          const now = document.timeline.currentTime;
          work.pictures += now === last ? 0 : 1;
          last = now;
        });
      }
      watch('texImage2D', (gl, given) => {
        const { width, height } =
          given.length > 6
            ? { width: given[3] as number, height: given[4] as number }
            : (given[5] as { readonly width: number; readonly height: number });
        sizes.set(gl.getParameter(gl.TEXTURE_BINDING_2D), width * height * 4);
      });
      watch('deleteTexture', (_gl, [texture]) => {
        sizes.delete(texture);
      });
    }
  });

/** How many pictures are drawn while nobody does anything. */
const picturesAtRest = async (page: Page): Promise<number> => {
  await page.evaluate(() => {
    (window as unknown as { work: Work }).work.pictures = 0;
  });
  await page.waitForTimeout(LOOK_MS);
  return page.evaluate(() => (window as unknown as { work: Work }).work.pictures);
};

const bytesInCard = (page: Page): Promise<number> =>
  page.evaluate(() => (window as unknown as { work: Work }).work.bytes);

const secrets = kept(content, 'release-1-secrets');

const at = async (page: Page, position: GameState['position'], more: Partial<GameState> = {}): Promise<Player> => {
  await watchCard(page);
  const player = await Player.resume(page, { ...secrets, position, ...more });
  // The curtain has to be up.
  await page.waitForTimeout(LOOK_MS);
  return player;
};

test('nothing is drawn while nothing moves', async ({ page }) => {
  const player = await at(page, { mapId: 'smithy', x: 5, y: 5, facing: 'down' });
  await player.press('Escape');
  await page.waitForTimeout(LOOK_MS);
  expect(await picturesAtRest(page)).toBe(0);
});

test('the title screen draws nothing once it has settled', async ({ page }) => {
  await watchCard(page);
  await Player.open(page);
  await page.waitForTimeout(LOOK_MS * 2);
  expect(await picturesAtRest(page)).toBe(0);
});

for (const [place, position] of Object.entries({
  'a house': { mapId: 'inn', x: 3, y: 5, facing: 'down' },
  'a village with a brook': { mapId: 'hearthmere', x: 14, y: 14, facing: 'down' },
} as const)) {
  test(`in ${place}, pictures are only drawn for people and water that move`, async ({ page }) => {
    await at(page, position);
    const pictures = await picturesAtRest(page);
    // Otherwise this test has overlooked them.
    expect(pictures).toBeGreaterThan(0);
    // People who walk on the spot take 5 or 6 steps in a second, but not all at once.
    expect(pictures).toBeLessThan(25);
  });
}

test('pictures take little of the memory of the graphics card', async ({ page }) => {
  await at(page, { mapId: 'hearthmere', x: 14, y: 14, facing: 'down' });
  const bytes = await bytesInCard(page);
  // Otherwise this test has overlooked them.
  expect(bytes).toBeGreaterThan(MOST_PICTURE_BYTES / 2);
  expect(bytes).toBeLessThan(MOST_PICTURE_BYTES);
});

test('the program stays small', () => {
  const programs = readdirSync(PROGRAM).filter((name) => name.endsWith('.js'));
  const bytes = programs.map((name) => gzipSync(readFileSync(join(PROGRAM, name))).length);
  expect(bytes.reduce((sum, size) => sum + size, 0)).toBeLessThan(MOST_PROGRAM_BYTES);
});
