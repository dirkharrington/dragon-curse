import { expect, test, type Page } from '@playwright/test';

import type { Hero } from '../../src/core/party/hero';
import { terrainAt, type WorldMap } from '../../src/core/world/map';
import { findWay, type Place } from '../../tools/play/way';
import { flags, ready } from './party';
import { content, Player } from './player';

const party = (level: number): Hero[] => [
  ready('rowan', level, { weapon: 'dawnbrand', armour: 'seal-coat', shield: 'whalebone-shield' }),
  ready('wren', level, { weapon: 'briar-bow', armour: 'seal-coat', shield: 'round-of-oak' }),
  ready('osric', level, { weapon: 'whalebone-staff', armour: 'bark-mail' }),
];

const IN_SALTWICK = {
  ...flags('has-blade', 'king-cursed', 'dawnbrand-mended', 'wren-joined', 'names-back'),
  ...flags('sent-to-coast', 'chapter-three', 'saw-the-sea', 'saw-saltwick', 'met-osric'),
};
const IN_THE_TOWER = { ...IN_SALTWICK, ...flags('osric-joined', 'has-lamp-key', 'saw-tower') };

/** Saves into the first place, closes the page, and goes on from there. */
const comeBack = async (page: Page, player: Player, place: string): Promise<void> => {
  await player.press('Escape', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter', 'Enter');
  await expect(player.spoken).toContainText('Saved.');
  expect(await player.saved('save-1')).toEqual(player.state);
  await page.reload();
  await expect(player.spoken).toHaveText('Continue');
  await player.press('ArrowDown', 'ArrowDown', 'Enter', 'Enter');
  await expect(player.spoken).toHaveText(place);
  await page.waitForTimeout(900);
};

test('Osric closes the book and comes along', async ({ page }) => {
  const [rowan, wren] = party(17) as [Hero, Hero];
  const player = await Player.resume(page, {
    chapter: 3,
    position: { mapId: 'infirmary', x: 8, y: 9, facing: 'up' },
    flags: IN_SALTWICK,
    party: [rowan, wren],
  });
  await player.visit('osric');
  expect(player.state.party.map(({ id }) => id)).toEqual(['rowan', 'wren', 'osric']);
  expect((await player.heard()).join(' ')).toContain('Osric joins');
  await player.walkTo('infirmary', ({ x, y }) => x === 8 && y === 9);
  await player.press('Escape', 'ArrowDown', 'Enter');
  await expect(player.spoken).toContainText('Rowan');
  await player.press('ArrowRight', 'ArrowRight');
  await expect(player.spoken).toContainText('Osric');
});

test('the lamp opens one way through the tower and shuts another', async ({ page }) => {
  const player = await Player.resume(page, {
    chapter: 3,
    position: { mapId: 'lighthouse-foot', x: 12, y: 9, facing: 'up' },
    flags: IN_THE_TOWER,
    party: party(18),
    untilBattle: 99,
  });
  const canGoUp = (): boolean =>
    findWay(content, player.state, ({ mapId }) => mapId === 'lighthouse-rooms') !== null;
  expect(canGoUp()).toBe(false);
  await player.visit('wax-foot');
  await player.visit('chain-foot');
  expect(player.state.flags).toMatchObject({ 'lamp-lit': true });
  expect(canGoUp()).toBe(true);

  // The lamp still burns after the page has been closed.
  await comeBack(page, player, 'Foot of the Lighthouse');
  await player.walkTo('lighthouse-rooms');
  await player.visit('chain-rooms-west');
  expect(player.state.flags).not.toHaveProperty('lamp-lit');
});

test('the Drowned Keeper fights in one way by light and in another by dark', async ({ page }) => {
  test.setTimeout(240_000);
  const player = await Player.resume(page, {
    chapter: 3,
    position: { mapId: 'lamp-room', x: 11, y: 13, facing: 'up' },
    flags: { ...IN_THE_TOWER, ...flags('heard-keeper') },
    party: party(27),
    bag: { potion: 5, 'waking-salts': 1 },
  });
  await player.visit('keeper-near-3');
  expect(player.state.flags).toMatchObject({ 'light-burns': true });
  const heard = await player.heard();
  const [warns, turns, warnsAgain] = ['reaches for the chain', 'It goes dark', 'shutters begin to glow'].map(
    (words) => heard.findIndex((line) => line.includes(words)),
  ) as [number, number, number];
  expect(warns).toBeGreaterThan(0);
  expect(turns).toBeGreaterThan(warns);
  expect(warnsAgain).toBeGreaterThan(turns);
  await player.visit('great-lamp-2');
  expect(player.state.bag['name-letter']).toBe(1);
});

test('the ship sails, is still at sea after a break, and lands', async ({ page }) => {
  const player = await Player.resume(page, {
    chapter: 3,
    position: { mapId: 'saltwick', x: 31, y: 30, facing: 'down' },
    flags: { ...IN_THE_TOWER, ...flags('heard-keeper', 'light-burns', 'lamp-lit', 'ship-yours') },
    party: party(21),
    untilBattle: 99,
  });
  await player.visit('gangway');
  await expect(player.spoken).toHaveText('The Grey Sound');
  await page.waitForTimeout(900);
  await player.walkTo('grey-sound', ({ x, y }) => x === 21 && y === 12);
  await comeBack(page, player, 'The Grey Sound');
  // Land stops a ship, and a landing stage does not.
  const sound = content.maps['grey-sound'] as WorldMap;
  const isLand = (at: Place): boolean => at.mapId === sound.id && terrainAt(sound, at) !== 'sea';
  expect(findWay(content, player.state, isLand)).toBeNull();
  await player.walkTo('gull-skerry');
  await player.visit('ember-nest');
  expect(player.state.bag['lost-ember']).toBe(1);
  await player.walkTo('grey-sound');
  await player.walkTo('dunmarrow-mole');
  await player.visit('dunmarrow-gate');
  expect((await player.heard()).join(' ')).toContain('Chapter 4 begins here');
});
