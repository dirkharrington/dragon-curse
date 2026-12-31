import { expect, test } from '@playwright/test';

import { newHero, newPiece, powerOf, xpForLevel, type Hero } from '../../src/core/party/hero';
import type { GameState } from '../../src/core/state/state';
import { content, Player } from './player';

const flags = (...names: readonly string[]): GameState['flags'] =>
  Object.fromEntries(names.map((name) => [name, true]));

/** Somebody who has come as far as the castle, with everything upgraded as often. */
const knight = (level: number, upgrades: number): readonly Hero[] => {
  const piece = (itemId: string) => ({ ...newPiece(itemId), level: upgrades });
  const gear = {
    weapon: piece('iron-sword'),
    armour: piece('padded-coat'),
    shield: piece('oak-shield'),
    charm: null,
  };
  const hero = { ...newHero(content, 'rowan'), xp: xpForLevel(level), gear };
  const { maxHp, maxMp } = powerOf(content, hero);
  return [{ ...hero, hp: maxHp, mp: maxMp }];
};

const AT_THE_FORGE: GameState['position'] = { mapId: 'royal-forge', x: 7, y: 4, facing: 'left' };

test('the dragon comes, the sword breaks, and the king turns to stone', async ({ page }) => {
  test.setTimeout(150_000);
  const player = await Player.resume(page, {
    position: { mapId: 'great-hall', x: 10, y: 9, facing: 'up' },
    flags: flags('has-blade', 'cellar-open', 'beat-gnawbrand', 'has-scabbard'),
    bag: { 'kings-blade': 1 },
    party: knight(8, 0),
  });
  await player.visit('jubilee');
  expect(player.state.flags).toMatchObject({ 'king-cursed': true, 'dragon-gone': true });
  expect(player.state.bag).toEqual({});
  expect(player.state.armoury).toEqual([newPiece('dawnbrand-broken')]);
  await player.walkTo('aldercrest');
  await expect.poll(() => player.saved('autosave')).toEqual(player.state);
});

test('an upgrade at the forge can be seen on the sword, and felt in a fight', async ({ page }) => {
  test.setTimeout(150_000);
  const player = await Player.resume(page, {
    position: AT_THE_FORGE,
    flags: flags('has-blade', 'met-orla'),
    bag: { 'iron-scrap': 6, 'minor-potion': 3 },
    gold: 100,
    untilBattle: 1,
    party: knight(8, 0),
  });
  const attack = (): number => powerOf(content, player.state.party[0] as Hero).attack;
  const before = attack();
  await player.visit('orla');
  expect(attack()).toBeGreaterThan(before);
  expect(player.state.party[0]?.gear.weapon).toEqual({ itemId: 'iron-sword', level: 1, temper: null });

  await player.press('Escape');
  await expect(player.spoken).toContainText('Items');
  await player.press('ArrowDown', 'Enter');
  await expect(player.spoken).toContainText('Weapon: Iron Sword +1');
  await player.press('Escape', 'Escape');

  // Every blow that is seen on the screen is compared with the rules.
  await player.walkTo('vale', ({ x, y }) => x === 32 && y === 40);
  expect(player.state.beaten).not.toEqual({});
});

test('Sir Halvard gives up his post', async ({ page }) => {
  test.setTimeout(240_000);
  const player = await Player.resume(page, {
    position: { mapId: 'halvards-tomb', x: 8, y: 11, facing: 'up' },
    shrine: { mapId: 'undercroft-lower', x: 24, y: 19, facing: 'up' },
    flags: flags('has-blade', 'king-cursed', 'dragon-gone', 'knows-dawnbrand'),
    bag: { 'minor-potion': 9, potion: 9 },
    party: knight(14, 2),
  });
  await player.visit('halvard-near');
  expect(player.state.flags).toMatchObject({ 'halvard-relieved': true, 'has-heart': true });
  expect(player.state.beaten).toEqual({ halvard: 1 });
  await player.walkTo('undercroft-lower');
  await expect.poll(() => player.saved('autosave')).toEqual(player.state);
});

test('Dawnbrand is mended, worn, and still there after closing the page', async ({ page }) => {
  test.setTimeout(150_000);
  const player = await Player.resume(page, {
    position: AT_THE_FORGE,
    flags: flags('has-blade', 'king-cursed', 'dragon-gone', 'knows-dawnbrand', 'has-heart', 'met-orla'),
    bag: { 'dawn-heart': 1 },
    armoury: [newPiece('dawnbrand-broken')],
    party: knight(10, 1),
  });
  await player.visit('orla');
  expect(player.state.armoury).toEqual([newPiece('dawnbrand')]);
  expect(player.state.bag).toEqual({});

  await player.press('Escape');
  await expect(player.spoken).toContainText('Items');
  await player.press('ArrowDown', 'Enter', 'Enter');
  await expect(player.spoken).toContainText('Dawnbrand');
  await player.press('Enter');
  player.do({ type: 'equip', hero: 0, slot: 'weapon', piece: 0 });
  await expect(player.spoken).toContainText('Weapon: Dawnbrand');
  await player.press('Escape', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter', 'Enter');
  await expect(player.spoken).toContainText('Saved.');
  expect(await player.saved('save-1')).toEqual(player.state);

  await page.reload();
  await expect(player.spoken).toHaveText(/Continue$/);
  await player.press('ArrowDown', 'ArrowDown', 'Enter', 'Enter');
  await expect(player.spoken).toHaveText('The Royal Forge');
  await page.waitForTimeout(900);
  await player.walkTo('aldercrest');
  await expect.poll(() => player.saved('autosave')).toEqual(player.state);
});

test('the road to chapter 2 leads over the mended bridge', async ({ page }) => {
  const player = await Player.resume(page, {
    position: { mapId: 'vale', x: 49, y: 22, facing: 'right' },
    flags: flags('has-blade', 'king-cursed', 'sent-east'),
    party: knight(10, 1),
    untilBattle: 99,
  });
  await player.visit('far-bank');
  expect(player.state).toMatchObject({ chapter: 2, flags: { 'chapter-two': true } });
});
