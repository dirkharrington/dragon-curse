import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

import { expect, test, type Page } from '@playwright/test';

import type { GameState } from '../../src/core/state/state';
import { kept } from '../helpers/spire';
import { bytesInCard, LOOK_MS, picturesAtRest, watchCard } from './card';
import { content, Player } from './player';

// These tests count things instead of measuring time, because no two computers are equally fast.

// The other journeys ask for less motion, and then even water stands still.
test.use({ contextOptions: { reducedMotion: 'no-preference' } });

const PROGRAM = new URL('../../dist/assets', import.meta.url).pathname;
const MOST_PROGRAM_BYTES = 450_000;
const MOST_PICTURE_BYTES = 10_000_000;

/** How long the name of a place can be seen, and a little longer. */
const SIGN_MS = 4000;

const secrets = kept(content, 'release-1-secrets');

/** Goes on at a place, and waits until the sign with its name is gone. */
const at = async (page: Page, position: GameState['position'], untilBattle = 99): Promise<Player> => {
  await watchCard(page);
  const player = await Player.resume(page, { ...secrets, position, untilBattle });
  await page.waitForTimeout(SIGN_MS);
  return player;
};

test('nothing is drawn while nothing moves', async ({ page }) => {
  await watchCard(page);
  await Player.open(page);
  await page.waitForTimeout(LOOK_MS * 2);
  expect(await picturesAtRest(page), 'on the title screen').toBe(0);
  const player = await at(page, { mapId: 'inn', x: 3, y: 5, facing: 'down' });
  expect(await picturesAtRest(page), 'in a house').toBe(0);
  await player.press('Escape');
  await page.waitForTimeout(LOOK_MS);
  expect(await picturesAtRest(page), 'with the menu open').toBe(0);
});

test('water moves, but not in every frame', async ({ page }) => {
  await at(page, { mapId: 'hearthmere', x: 31, y: 11, facing: 'right' });
  const pictures = await picturesAtRest(page);
  expect(pictures).toBeGreaterThan(0);
  // It changes two or three times in a second, and every new picture is drawn twice.
  expect(pictures).toBeLessThanOrEqual(8);
});

test('pictures take little of the memory of the graphics card', async ({ page }) => {
  // No other part of the world has as many things of its own.
  await at(page, { mapId: 'mill-cellar', x: 3, y: 4, facing: 'down' }, 1);
  const walking = await bytesInCard(page);
  // Otherwise this test has overlooked them.
  expect(walking).toBeGreaterThan(MOST_PICTURE_BYTES / 2);
  expect(walking).toBeLessThan(MOST_PICTURE_BYTES);

  await page.keyboard.press('ArrowRight', { delay: 300 });
  await expect(page.locator('#spoken')).toContainText('Attack');
  const fighting = await bytesInCard(page);
  expect(fighting, 'in a battle').toBeGreaterThan(walking);
  expect(fighting, 'in a battle').toBeLessThan(MOST_PICTURE_BYTES);
});

test('the program stays small', () => {
  const programs = readdirSync(PROGRAM).filter((name) => name.endsWith('.js'));
  const bytes = programs.map((name) => gzipSync(readFileSync(join(PROGRAM, name))).length);
  expect(bytes.reduce((sum, size) => sum + size, 0)).toBeLessThan(MOST_PROGRAM_BYTES);
});
