import { expect, test } from '@playwright/test';

import { ordersFor } from '../../tools/play/tactics';
import { atTheLastDoor, withTheName } from '../helpers/spire';
import { comeBack, without } from './party';
import { content, Player } from './player';

const top = { ...atTheLastDoor(content, 'story'), untilBattle: 999 };
const named = withTheName(content);

test('a word is handed over, does its work, and can be taken back', async ({ page }) => {
  test.setTimeout(240_000);
  const { flags, bag } = top;
  const player = await Player.resume(page, {
    ...top,
    position: { mapId: 'spire-moor', x: 21, y: 18, facing: 'up' },
    bag: { ...bag, 'word-bridge': 0 },
    flags: without(flags, 'saw-spire', 'knows-bridge', 'has-bridge'),
  });
  await player.visit('perpetua');
  await player.visit('coats-bridge');
  expect(player.state.bag['word-bridge']).toBe(1);
  await player.visit('cloak-gap', '"Bridge"');
  expect(player.state.bag['word-bridge'] ?? 0).toBe(0);
  await comeBack(page, player, 'The Cloakroom');
  await player.walkTo('spire-one', ({ y }) => y < 26);
  await player.visit('cloak-gap-far', 'Take the word back');
  expect(player.state.flags['cloak-gap']).not.toBe(true);
  await player.visit('cloak-stair', '"Bridge"');
  await player.walkTo('spire-two');
});

test('the captain does what the last in the row does', async ({ page }) => {
  test.setTimeout(420_000);
  const { flags } = top;
  const player = await Player.resume(page, {
    ...top,
    position: { mapId: 'spire-three', x: 14, y: 4, facing: 'right' },
    flags: without(flags, 'met-morrow', 'beat-morrow'),
  });
  await player.visit('morrow-near-0');
  const heard = (await player.heard()).join(' ');
  expect(heard).toContain('Captain Morrow does what Tamsin did');
  expect(heard).toContain('Which side is winning?');
  expect(player.state.flags['beat-morrow']).toBe(true);
  await comeBack(page, player, 'The Long Table');
});

test('without the name the story ends one way, and the last door is there again', async ({ page }) => {
  test.setTimeout(600_000);
  const player = await Player.resume(page, { ...top, flags: { ...top.flags, 'last-door-open': true } });
  let taken = 0;
  player.plan = (state) => {
    taken += state.battle?.words.gone === null ? 0 : 1;
    return ordersFor(content, state);
  };
  await player.visit('summit-0');
  expect(taken).toBeGreaterThan(0);
  expect(player.state.position.mapId).toBe('after-hall');
  expect(player.state.flags).toMatchObject({ 'seen-tune': true, 'king-free': true, 'day-after': true });
  await player.visit('after-ilse');
  await player.visit('after-hobb');
  await player.visit('after-work');
  expect(player.state.position.mapId).toBe('spire-five');
  expect(player.state.flags['saw-an-ending']).toBe(true);
  expect(player.state.flags['day-after']).not.toBe(true);
  await comeBack(page, player, 'The Study', 'Endings: 1 of 2. ');
});

test('the name is spelled wrong, and then right, and it ends the other way', async ({ page }) => {
  test.setTimeout(600_000);
  const player = await Player.resume(page, { ...named, untilBattle: 999 });
  player.mistakes = ['SILERUA'];
  await player.visit('summit-0');
  const heard = (await player.heard()).join(' ');
  expect(heard).toContain('The first letter came from the rat.');
  expect(heard).toContain('Aurelis draws breath behind you.');
  expect(player.state.position.mapId).toBe('after-hall');
  expect(player.state.flags).toMatchObject({ 'seen-name': true, 'king-free': true, 'day-after': true });
  await player.visit('after-ilse');
  await player.visit('after-nettie');
  await player.visit('after-work');
  expect(player.state.flags['saw-an-ending']).toBe(true);
  expect(player.state.flags['dragon-free']).not.toBe(true);
  await comeBack(page, player, 'The Study', 'Endings: 1 of 2. ');
});
