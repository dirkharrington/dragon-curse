import { expect, test } from '@playwright/test';

import { Player } from './player';

test('Rowan takes the blade, finds the secret and reaches the gate', async ({ page }) => {
  const player = await Player.begin(page);
  await player.use(4, 4, 'right', 1);
  expect(player.state.bag['kings-blade']).toBe(1);

  await player.walkTo(6, 8);
  expect(player.state.position.mapId).toBe('hearthmere');

  await player.use(16, 16, 'right', 0);
  await player.use(22, 11, 'left');
  await player.use(12, 3, 'right');
  expect(player.state.bag['lost-ember']).toBe(1);

  await player.use(16, 16, 'right');
  await player.walkTo(19, 26);
  await expect(player.spoken).toHaveText('');
});

test('every house can be entered and left', async ({ page }) => {
  const player = await Player.begin(page);
  await player.walkTo(6, 8);
  for (const [x, y, name] of [
    [26, 8, 'inn'],
    [6, 17, 'maud-cottage'],
  ] as const) {
    await player.walkTo(x, y);
    expect(player.state.position.mapId).toBe(name);
    await player.leave();
    expect(player.state.position.mapId).toBe('hearthmere');
  }
});
