import { expect, test } from '@playwright/test';

import { Player } from './player';

test('Rowan takes the blade, finds the secret and reaches the gate', async ({ page }) => {
  const player = await Player.begin(page);
  await player.visit('brannoc', 1);
  expect(player.state.bag['kings-blade']).toBe(1);

  await player.visit('pip');
  await player.visit('ember-behind-smithy');
  expect(player.state.bag['lost-ember']).toBe(1);

  await player.visit('pip');
  await player.visit('south-gate');
  await expect(player.spoken).toHaveText('');
});

test('every house can be entered and left', async ({ page }) => {
  const player = await Player.begin(page);
  for (const mapId of ['inn', 'maud-cottage', 'mill']) {
    await player.walkTo(mapId);
    await player.walkTo('hearthmere');
  }
  await expect.poll(() => player.saved('autosave')).toEqual(player.state);
});
