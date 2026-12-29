import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

import { expect, test, type Page } from '@playwright/test';

import type { GameState } from '../../src/core/state/state';
import { kept } from '../helpers/spire';
import { bytesInCard, LOOK_MS, picturesAtRest, watchCard } from './card';
import { content, Player } from './player';

// These tests count things instead of measuring time, because no two computers are equally fast.

const PROGRAM = new URL('../../dist/assets', import.meta.url).pathname;
const MOST_PROGRAM_BYTES = 740_000;
const MOST_PICTURE_BYTES = 15_000_000;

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
