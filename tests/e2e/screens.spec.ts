import { expect, test, type Page } from '@playwright/test';

import { newPiece } from '../../src/core/party/hero';
import type { GameState } from '../../src/core/state/state';
import { THEME } from '../../src/game/ui/theme';
import { USUAL, writeControls } from '../../src/platform/input/keys';
import type { WorldMap } from '../../src/core/world/map';
import { unseen } from '../../src/core/world/sight';
import { flags, ready } from './party';
import { content, Player } from './player';

/** The name of a place is shown for this long. */
const BANNER_MS = 2800;

const picture = async (page: Page, name: string): Promise<void> => {
  await page.waitForTimeout(100);
  await expect(page).toHaveScreenshot(`${name}.png`);
};

/** Somebody who has been around for a while. */
const SEASONED: Partial<GameState> = {
  position: { mapId: 'smithy', x: 5, y: 5, facing: 'down' },
  flags: { 'has-blade': true, 'cellar-open': true },
  party: [
    {
      id: 'rowan',
      xp: 210,
      hp: 31,
      mp: 9,
      gear: { weapon: newPiece('boar-spear'), armour: newPiece('leather-apron'), shield: null, charm: null },
    },
  ],
  bag: { 'minor-potion': 4, potion: 1, antidote: 2, 'kings-blade': 1, 'lost-ember': 1 },
  armoury: [newPiece('pot-lid'), newPiece('smiths-hammer'), newPiece('iron-sword')],
  gold: 230,
};

/** Two of them in the forest. */
const PAIR: Partial<GameState> = {
  chapter: 2,
  flags: { 'has-blade': true, 'king-cursed': true, 'sent-east': true, 'wren-joined': true },
  party: [
    {
      id: 'rowan',
      xp: 3200,
      hp: 91,
      mp: 20,
      gear: {
        weapon: { itemId: 'dawnbrand', level: 2, temper: 'keen' },
        armour: newPiece('guards-plate'),
        shield: newPiece('kite-shield'),
        charm: null,
      },
    },
    {
      id: 'wren',
      xp: 3200,
      hp: 74,
      mp: 24,
      gear: {
        weapon: newPiece('hunters-bow'),
        armour: newPiece('rangers-cloak'),
        shield: null,
        charm: null,
      },
    },
  ],
  bag: { potion: 3 },
};

/** All three of them, and strong enough for anything by the sea. */
const TRIO: Partial<GameState> = {
  chapter: 3,
  flags: flags('has-blade', 'king-cursed', 'sent-east', 'wren-joined', 'osric-joined', 'sailed'),
  party: [
    ready('rowan', 40, { weapon: 'dawnbrand', armour: 'seal-coat', shield: 'whalebone-shield' }),
    ready('wren', 40, { weapon: 'briar-bow', armour: 'seal-coat' }),
    ready('osric', 40, { weapon: 'whalebone-staff', armour: 'bark-mail' }),
  ],
  bag: { potion: 5 },
};

/** All four of them, a long way north. */
const FOUR: Partial<GameState> = {
  chapter: 5,
  flags: flags('has-blade', 'king-cursed', 'wren-joined', 'osric-joined', 'tamsin-joined', 'saw-frostgate', 'saw-glacier'),
  party: [
    ready('rowan', 34, { weapon: 'dawnbrand', armour: 'seal-coat', shield: 'whalebone-shield' }),
    ready('wren', 34, { weapon: 'crank-bow', armour: 'seal-coat' }),
    ready('osric', 34, { weapon: 'whalebone-staff', armour: 'bark-mail' }),
    ready('tamsin', 34, { weapon: 'glass-rod', armour: 'glassblowers-coat' }),
  ],
  bag: { potion: 5 },
};

/** The same person at the royal forge, some time later. */
const SMITH: Partial<GameState> = {
  ...SEASONED,
  position: { mapId: 'royal-forge', x: 7, y: 3, facing: 'left' },
  flags: Object.fromEntries(
    [
      ...['has-blade', 'cellar-open', 'beat-gnawbrand', 'has-scabbard', 'met-orla', 'hinges-asked'],
      ...['hinges-made', 'hinges-hung', 'goose-heard', 'goose-met', 'ember-behind-smithy', 'cellar-wall'],
    ].map((flag) => [flag, true]),
  ),
  party: [
    {
      id: 'rowan',
      xp: 900,
      hp: 58,
      mp: 14,
      gear: {
        weapon: { itemId: 'iron-sword', level: 2, temper: null },
        armour: { itemId: 'padded-coat', level: 1, temper: null },
        shield: newPiece('oak-shield'),
        charm: null,
      },
    },
  ],
  armoury: [newPiece('boar-spear'), { itemId: 'smiths-hammer', level: 3, temper: null }],
  bag: { 'minor-potion': 4, 'iron-scrap': 1, 'sharp-fang': 3, 'old-steel': 2 },
  beaten: { 'cellar-rat': 14, 'flour-moth': 9, candlewisp: 3, gnawbrand: 1 },
};

/** What they have seen on the way: the village and its cellars, half of the fields, and part of the town. */
const SEEN: GameState['seen'] = Object.fromEntries(
  [['hearthmere', 1], ['mill-cellar', 1], ['old-barrow', 1], ['vale', 0.6], ['royal-forge', 1], ['aldercrest', 0.7]].map(
    ([id, part]) => {
      const map = content.maps[id as string] as WorldMap;
      const [size, letters] = unseen(map).split(':') as [string, string];
      return [map.id, `${size}:${letters.replace(/./g, (_letter, at: number) => (at < letters.length * Number(part) ? '_' : 'A'))}`];
    },
  ),
);

test.describe('the screens look as approved', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime('2026-01-05T09:30:00Z');
  });

  test('title and settings', async ({ page }) => {
    await Player.open(page);
    await page.waitForTimeout(300);
    await picture(page, 'title');
    await page.keyboard.press('ArrowUp', { delay: 40 });
    await page.keyboard.press('Enter', { delay: 40 });
    await expect(page.locator('#spoken')).toContainText('Text speed: Normal');
    await picture(page, 'settings');
  });

  test('own keys', async ({ page }) => {
    const keyboard = { ...USUAL.keyboard, up: ['KeyI'], confirm: ['ShiftRight'] };
    const gamepad = { ...USUAL.gamepad, confirm: ['2'], cancel: ['9'] };
    await Player.store(page, 'controls', writeControls({ keyboard, gamepad }, new Map()));
    await Player.open(page);
    await page.waitForTimeout(300);
    await picture(page, 'title-own-keys');
    for (const key of ['KeyI', 'ShiftRight', 'KeyI', 'KeyI', 'KeyI', 'ShiftRight']) {
      await page.keyboard.press(key, { delay: 40 });
      await page.waitForTimeout(40);
    }
    await expect(page.locator('#spoken')).toContainText('Up: I');
    await picture(page, 'keys');
    await page.keyboard.press('ShiftRight', { delay: 40 });
    await expect(page.locator('#spoken')).toContainText('Press the new key for Up.');
    await picture(page, 'keys-waiting');
  });

  test('field and dialogue', async ({ page }) => {
    const player = await Player.begin(page);
    await player.walkTo('smithy', ({ x, y }) => x === 5 && y === 5);
    await page.waitForTimeout(BANNER_MS);
    await picture(page, 'smithy');
    await player.walkTo('hearthmere', ({ x, y }) => x === 21 && y === 16);
    await page.waitForTimeout(BANNER_MS);
    await picture(page, 'village');
    await player.walkTo('hearthmere', ({ x, y }) => x === 20 && y === 16);
    await player.press('ArrowUp', 'Enter');
    await expect(player.spoken).toContainText('The water is black');
    await picture(page, 'dialogue');
  });

  test('the pages of the menu', async ({ page }) => {
    const player = await Player.resume(page, SEASONED);
    await player.press('Escape');
    await expect(player.spoken).toContainText('Items');
    await picture(page, 'menu');
    await player.press('Enter');
    await expect(player.spoken).toContainText('Minor Potion');
    await picture(page, 'items');
    await player.press('Escape', 'ArrowDown', 'Enter', 'Enter', 'ArrowDown');
    await expect(player.spoken).toContainText('Iron Sword');
    await picture(page, 'equipment');
    await player.press('Escape', 'Escape', 'ArrowDown', 'Enter');
    await expect(player.spoken).toContainText('Hammer Blow');
    await picture(page, 'skills');
    await player.press('Escape', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter', 'Enter');
    await expect(player.spoken).toContainText('Saved.');
    await picture(page, 'save');
    await player.press('Enter');
    await expect(player.spoken).toContainText('Replace what is in Slot 1?');
    await picture(page, 'question');
  });

  test('a shop', async ({ page }) => {
    const player = await Player.resume(page, {
      ...SEASONED,
      position: { mapId: 'smithy', x: 5, y: 4, facing: 'left' },
      flags: { 'has-blade': true },
    });
    await player.press('Enter');
    await expect(player.spoken).toContainText('Brannoc');
    await player.press('Enter');
    await expect(player.spoken).toContainText('Show me');
    await player.press('Enter');
    await expect(player.spoken).toContainText('Hearthmere Smithy');
    await player.press('ArrowDown', 'ArrowDown');
    await expect(player.spoken).toContainText('Padded Coat');
    await picture(page, 'shop');
    await player.press('ArrowUp', 'ArrowUp', 'Enter', 'ArrowUp');
    await expect(player.spoken).toContainText('Buy Boar Spear: 2');
    await picture(page, 'shop-count');
  });

  test('the forge', async ({ page }) => {
    const player = await Player.resume(page, SMITH);
    await player.press('Enter');
    await expect(player.spoken).toContainText('Hot enough for you?');
    await player.press('Enter');
    await expect(player.spoken).toContainText('To the forge');
    await player.press('Enter');
    await expect(player.spoken).toContainText('Iron Sword +2: Rowan');
    await picture(page, 'forge');
    await player.press('ArrowDown');
    await expect(player.spoken).toContainText('You still need');
    await picture(page, 'forge-missing');
    await player.press('ArrowUp', 'Enter');
    await expect(player.spoken).toContainText('Forge it?');
    await picture(page, 'forge-question');
    await player.press('Escape', 'ArrowRight', 'ArrowUp', 'Enter');
    await expect(player.spoken).toContainText('Keen');
    await picture(page, 'forge-temper');
  });

  test('the journal', async ({ page }) => {
    const player = await Player.resume(page, SMITH);
    await player.press('Escape', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter');
    await expect(player.spoken).toContainText('Journal. ');
    await picture(page, 'journal-quests');
    await player.press('ArrowRight', 'ArrowDown');
    await expect(player.spoken).toContainText('Weak to');
    await picture(page, 'journal-creatures');
    await player.press('ArrowRight', 'ArrowDown', 'ArrowDown');
    await expect(player.spoken).toContainText('Unknown');
    await picture(page, 'journal-secrets');
  });

  test('the awards', async ({ page }) => {
    const state = { ...SMITH, gold: 24_999, flags: { ...SMITH.flags, wished: true } } as const;
    const player = await Player.resume(page, state, {}, 'proven');
    await page.waitForTimeout(BANNER_MS);
    await player.press('Escape', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter', 'ArrowRight', 'ArrowRight', 'ArrowRight');
    await expect(player.spoken).toContainText('Awards. Somebody Had To');
    for (let line = 0; line < 37; line += 1) {
      await player.press('ArrowDown');
    }
    await expect(player.spoken).toContainText('So far');
    await picture(page, 'journal-awards-open');
    await player.press('ArrowDown');
    await expect(player.spoken).toContainText('Won');
    await picture(page, 'journal-awards');
  });

  test('the map', async ({ page }) => {
    const player = await Player.resume(page, {
      ...SMITH,
      position: { mapId: 'aldercrest', x: 24, y: 20, facing: 'down' },
      flags: { ...SMITH.flags, 'king-cursed': true, 'sent-east': true },
      seen: SEEN,
    });
    await player.press('Escape', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter');
    await expect(player.spoken).toContainText('Map of Aldercrest');
    await player.press('ArrowDown');
    await picture(page, 'map');
    await player.press('ArrowRight');
    await expect(player.spoken).toContainText('Everywhere. Aldermere Vale');
    await picture(page, 'map-regions');
    await player.press('Enter', 'ArrowUp');
    await expect(player.spoken).toContainText('Aldermere Vale');
    await picture(page, 'map-places');
  });

  test('the card between chapters', async ({ page }) => {
    const player = await Player.resume(page, {
      ...SMITH,
      position: { mapId: 'vale', x: 52, y: 22, facing: 'right' },
      flags: { 'has-blade': true, 'king-cursed': true, 'sent-east': true },
    });
    await page.waitForTimeout(BANNER_MS);
    await picture(page, 'vale');
    await player.press('ArrowRight');
    await expect(player.spoken).toContainText('smell of resin');
    await page.waitForTimeout(40);
    await player.press('Enter');
    await expect(player.spoken).toContainText('it is suddenly quiet');
    await page.waitForTimeout(40);
    await player.press('Enter');
    await expect(player.spoken).toHaveText('Chapter 2. The Forest That Forgets.');
    await page.waitForTimeout(700);
    await picture(page, 'chapter');
    await player.press('Enter');
    await expect(player.spoken).toHaveText('');
  });

  test('a battle', async ({ page }) => {
    const player = await Player.resume(page, {
      ...SEASONED,
      position: { mapId: 'old-barrow', x: 6, y: 15, facing: 'down' },
      untilBattle: 1,
    });
    await player.press('ArrowRight');
    await expect(player.spoken).toHaveText(/\. Attack$/);
    await picture(page, 'battle');
    await player.press('ArrowDown', 'Enter');
    await expect(player.spoken).toContainText('Hammer Blow');
    await picture(page, 'battle-skills');
    await player.press('Escape', 'ArrowUp', 'Enter');
    await expect(player.spoken).not.toHaveText('Attack');
    await picture(page, 'battle-target');
  });

  test('a party of two', async ({ page }) => {
    const player = await Player.resume(page, {
      ...PAIR,
      position: { mapId: 'thornwood', x: 9, y: 8, facing: 'left' },
      untilBattle: 99,
    });
    for (let step = 0; step < 4; step += 1) {
      await player.press('ArrowRight');
      await page.waitForTimeout(200);
    }
    await page.waitForTimeout(BANNER_MS);
    await picture(page, 'party-field');
    await player.press('Escape');
    await expect(player.spoken).toContainText('Items');
    await picture(page, 'party-menu');
  });

  test('a battle of two', async ({ page }) => {
    const player = await Player.resume(page, {
      ...PAIR,
      position: { mapId: 'thornwood', x: 13, y: 17, facing: 'up' },
      untilBattle: 1,
    });
    await player.press('ArrowUp');
    await expect(player.spoken).toHaveText(/\. Attack$/);
    await player.press('ArrowDown');
    await expect(player.spoken).toContainText('Everyone strikes');
    await picture(page, 'battle-all');
    await player.press('ArrowUp', 'Enter', 'Enter');
    await expect(player.spoken).toHaveText(/Wren, .*\. Attack$/);
    await player.press('ArrowDown', 'Enter');
    await expect(player.spoken).toContainText('Pin Down');
    await picture(page, 'battle-second');
  });

  test('a battle of four, in the snow', async ({ page }) => {
    const player = await Player.resume(page, {
      ...FOUR,
      position: { mapId: 'snowfield', x: 28, y: 9, facing: 'up' },
      untilBattle: 6,
    });
    for (let step = 0; step < 5; step += 1) {
      await player.press('ArrowLeft');
      await page.waitForTimeout(200);
    }
    await page.waitForTimeout(BANNER_MS);
    await picture(page, 'snow');
    for (let step = 0; step < 20 && !/Attack$/.test((await player.spoken.textContent()) ?? ''); step += 1) {
      await player.press(step % 2 === 0 ? 'ArrowRight' : 'ArrowLeft');
      await page.waitForTimeout(200);
    }
    await expect(player.spoken).toHaveText(/\. Attack$/);
    await picture(page, 'battle-four');
  });

  test('the ship', async ({ page }) => {
    await Player.resume(page, {
      ...TRIO,
      position: { mapId: 'grey-sound', x: 21, y: 12, facing: 'right' },
      untilBattle: 99,
    });
    await page.waitForTimeout(BANNER_MS);
    await picture(page, 'ship');
  });

  test('the boss', async ({ page }) => {
    const player = await Player.resume(page, {
      ...SEASONED,
      position: { mapId: 'barrow-nest', x: 8, y: 9, facing: 'up' },
    });
    await page.waitForTimeout(BANNER_MS);
    await picture(page, 'nest');
    await player.press('ArrowUp');
    await page.waitForTimeout(200);
    await player.press('ArrowUp');
    for (const words of ['A heap of straw', 'The heap breathes', 'It is a rat']) {
      await expect(player.spoken).toContainText(words);
      await page.waitForTimeout(40);
      await player.press('Enter');
    }
    await expect(player.spoken).toHaveText(/\. Attack$/);
    await picture(page, 'boss');
  });
});

// Needs a clock that goes on: one picture fades into the other.
test('a battle that changes with the light', async ({ page }) => {
  const player = await Player.resume(page, {
    ...TRIO,
    position: { mapId: 'lamp-room', x: 11, y: 13, facing: 'up' },
  });
  // Nobody has to see the end of this. When both pictures are taken, no more orders are given.
  const both = new Promise<void>((resolve) => {
    player.plan = async (state) => {
      const round = state.battle?.round ?? 0;
      if (round === 1 || round === 5) {
        await expect(player.spoken).toHaveText(/Rowan, .*\. (Attack|Same again\. .*)$/, { timeout: 20_000 });
        // The numbers of the last blows float away.
        await page.waitForTimeout(THEME.time.float);
        await picture(page, round === 1 ? 'battle-light' : 'battle-dark');
      }
      if (round === 5) {
        resolve();
        return new Promise(() => undefined);
      }
      return state.party.map(() => ({ type: 'guard' }));
    };
  });
  await Promise.race([player.visit('keeper-near-3'), both]);
});

test('settings are kept for the next visit', async ({ page }) => {
  await Player.open(page);
  const spoken = page.locator('#spoken');
  await page.keyboard.press('ArrowUp', { delay: 40 });
  await page.keyboard.press('Enter', { delay: 40 });
  await expect(spoken).toContainText('Text speed: Normal');
  await page.keyboard.press('ArrowRight', { delay: 40 });
  await expect(spoken).toContainText('Text speed: Fast');
  await page.reload();
  await expect(spoken).toHaveText('New Game');
  await page.keyboard.press('ArrowUp', { delay: 40 });
  await page.keyboard.press('Enter', { delay: 40 });
  await expect(spoken).toContainText('Text speed: Fast');
});
