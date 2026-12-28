import { expect, test } from '@playwright/test';

import type { GearPiece } from '../../src/core/party/hero';
import { withTheName } from '../helpers/spire';
import { comeBack, flags } from './party';
import { content, Player } from './player';

const rich = { ...withTheName(content), untilBattle: 999 };
const FENN = flags('met-fenn', 'fenn-five', 'fenn-ten', 'fenn-fifteen', 'ember-doorstep');
const tempered = (piece: GearPiece | null): GearPiece | null => piece && { ...piece, level: 3, temper: 'ember' };
const DOWN_THERE = flags('fenn-twenty', 'saw-forge-stair', 'saw-forge-halls', 'found-first-forge', 'forge-lit');

test('twenty embers run away, and three of them open a door and shut it again', async ({ page }) => {
  test.setTimeout(300_000);
  const player = await Player.resume(page, {
    ...rich,
    position: { mapId: 'aldercrest', x: 34, y: 23, facing: 'up' },
    bag: { ...rich.bag, 'lost-ember': 5 },
    flags: { ...rich.flags, ...FENN },
  });
  await player.visit('fenn');
  expect(player.state.flags['fenn-twenty']).toBe(true);
  await player.visit('under-statue');
  expect(player.state.position.mapId).toBe('forge-stair');
  await player.visit('coals-first');
  await player.visit('bowl-first');
  expect(player.state.bag['hurrying-ember']).toBe(1);
  await comeBack(page, player, 'Under the Statue');
  await player.visit('bowl-first-far');
  expect(player.state.bag['hurrying-ember']).toBe(3);
  expect(player.state.flags['bowl-first']).not.toBe(true);
});

test('the First Smith borrows what she likes, and wakes the sword', async ({ page }) => {
  test.setTimeout(600_000);
  const player = await Player.resume(page, {
    ...rich,
    // There has to be something that she could like.
    party: rich.party.map((hero) => ({ ...hero, gear: { ...hero.gear, weapon: tempered(hero.gear.weapon) } })),
    position: { mapId: 'forge-fire', x: 20, y: 22, facing: 'up' },
    flags: { ...rich.flags, ...FENN, ...DOWN_THERE },
  });
  await player.visit('una');
  const heard = (await player.heard()).join(' ');
  expect(heard).toMatch(/Una borrows a temper from \w+: /);
  expect(player.state.flags['beat-una']).toBe(true);
  expect(player.state.party[0]?.gear.weapon?.itemId).toBe('dawnbrand-awake');
  // There is room for more on her anvil.
  await player.visit('una');
  await comeBack(page, player, 'The First Forge');
});

test('somebody in the cellar is called by his name', async ({ page }) => {
  test.setTimeout(300_000);
  const player = await Player.resume(page, {
    ...rich,
    position: { mapId: 'spire-one', x: 26, y: 26, facing: 'up' },
    flags: { ...rich.flags, ...flags('saw-an-ending', 'met-nameless', 'beat-nameless') },
  });
  player.mistakes = ['BIRNO'];
  await player.visit('cellar-stairs');
  await player.visit('robin-faint');
  expect((await player.heard()).join(' ')).toContain('Children draw what they');
  expect(player.state.flags['knows-robin']).toBe(true);
  expect(player.state.armoury).toContainEqual(expect.objectContaining({ itemId: 'name-tape' }));
  await comeBack(page, player, 'Behind the Coats');
});
