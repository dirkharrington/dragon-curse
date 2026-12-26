import { expect, test } from '@playwright/test';

import type { Hero } from '../../src/core/party/hero';
import { comeBack, flags, ready } from './party';
import { content, Player } from './player';

const party = (level: number): Hero[] => [
  ready('rowan', level, { weapon: 'dawnbrand', armour: 'seal-coat', shield: 'whalebone-shield' }),
  ready('wren', level, { weapon: 'crank-bow', armour: 'seal-coat', shield: 'round-of-oak' }),
  ready('osric', level, { weapon: 'whalebone-staff', armour: 'bark-mail', shield: 'round-of-oak' }),
  ready('tamsin', level, { weapon: 'glass-rod', armour: 'glassblowers-coat', shield: 'round-of-oak' }),
];

const AT_THE_GATE = {
  ...flags('has-blade', 'king-cursed', 'dawnbrand-mended', 'wren-joined', 'names-back', 'chapter-three'),
  ...flags('saw-the-sea', 'saw-saltwick', 'met-osric', 'osric-joined', 'light-burns', 'ship-yours', 'sailed'),
  ...flags('saw-dunmarrow'),
};
const IN_THE_MINES = {
  ...AT_THE_GATE,
  ...flags('dunmarrow-open', 'chapter-four', 'met-halla', 'met-tamsin', 'tamsin-joined', 'mine-open', 'saw-carts'),
};

test('the gate opens in the evening, and Tamsin puts out her fire', async ({ page }) => {
  test.setTimeout(150_000);
  const player = await Player.resume(page, {
    chapter: 3,
    position: { mapId: 'dunmarrow-mole', x: 14, y: 16, facing: 'down' },
    flags: AT_THE_GATE,
    party: party(23).slice(0, 3),
    untilBattle: 99,
  });
  await player.visit('dunmarrow-gate');
  await player.visit('halla');
  expect(player.state.chapter).toBe(4);
  await player.visit('tamsin');
  expect(player.state.party.map(({ id }) => id)).toEqual(['rowan', 'wren', 'osric', 'tamsin']);
  expect((await player.heard()).join(' ')).toContain('Tamsin joins');
  await comeBack(page, player, 'The Glassworks');
  await player.press('Escape');
  await expect(player.spoken).toContainText('Tamsin, level');
});

test('a lever sends the cart down the other track', async ({ page }) => {
  const player = await Player.resume(page, {
    chapter: 4,
    position: { mapId: 'mine-one', x: 11, y: 17, facing: 'right' },
    flags: IN_THE_MINES,
    party: party(24),
    untilBattle: 99,
  });
  await player.visit('cart-one-a');
  expect(player.state.position).toMatchObject({ mapId: 'mine-one', x: 24, y: 7 });
  await player.visit('cart-one-b');
  await player.visit('points-one');
  // The points stay as they are while the page is closed.
  await comeBack(page, player, content.maps['mine-one']?.name ?? '');
  await player.visit('cart-one-a');
  expect(player.state.position).toMatchObject({ mapId: 'mine-one', x: 24, y: 22 });
});

test('Ironmaw loses its plates one by one', async ({ page }) => {
  test.setTimeout(240_000);
  const player = await Player.resume(page, {
    chapter: 4,
    position: { mapId: 'engine-hall', x: 12, y: 15, facing: 'up' },
    flags: { ...IN_THE_MINES, ...flags('found-gallery-fourteen', 'track-mended', 'oske-free') },
    party: party(36),
    bag: { 'strong-potion': 5, 'waking-salts': 2 },
  });
  await player.visit('ironmaw');
  expect(player.state.flags).toMatchObject({ 'beat-ironmaw': true });
  const heard = (await player.heard()).join(' ');
  expect(heard).toContain('Ironmaw, behind 4 plates');
  expect(heard).toContain('A plate breaks off Ironmaw!');
});

test('the light in one shrine leads to the light in another', async ({ page }) => {
  const player = await Player.resume(page, {
    chapter: 4,
    position: { mapId: 'pit-head', x: 10, y: 11, facing: 'up' },
    flags: IN_THE_MINES,
    party: party(24),
    untilBattle: 99,
  });
  player.destination = 'saltwick';
  await player.visit('pit-shrine', 1);
  expect(player.state.position.mapId).toBe('saltwick');
  await comeBack(page, player, 'Saltwick');
  // And from there back to where the story goes on.
  player.destination = 'pit-head';
  await player.visit('saltwick-shrine', 1);
  expect(player.state.position.mapId).toBe('pit-head');
});
