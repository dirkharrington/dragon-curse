import { expect, test } from '@playwright/test';

import { Player } from './player';

test('Brannoc explains how to fight, and waits until it is done his way', async ({ page }) => {
  const player = await Player.begin(page);
  const [before] = player.state.party;
  let round = 0;
  const { plan } = player;
  player.plan = async (state) => {
    round += 1;
    if (round === 1) {
      await expect(player.spoken).toHaveText(/Rowan, .*\. Attack$/, { timeout: 20_000 });
      await page.waitForTimeout(400);
      await expect(page).toHaveScreenshot('lesson.png');
      // What is not due yet does nothing, and says why.
      await player.press('ArrowDown');
      await expect(player.spoken).toHaveText('Skills. Not now. Choose Attack. Then say who it is meant for.');
      await player.press('Enter');
      await expect(player.spoken).toHaveText('Skills. Not now. Choose Attack. Then say who it is meant for.');
      await player.press('ArrowUp');
      await expect(player.spoken).toHaveText('Attack');
      // Thinking twice about who it is meant for is no mistake.
      await player.press('Enter');
      await expect(player.spoken).toHaveText('The Dummy');
      await player.press('Escape');
      player.hasLookedAround = true;
    }
    return plan(state);
  };
  await player.visit('brannoc');

  expect(player.battles).toBe(2);
  const [after] = player.state.party;
  // It was only practice: whoever comes out of it is as well as before, and a little wiser.
  expect(after?.gear).toEqual(before?.gear);
  expect(after?.hp).toBeGreaterThanOrEqual(before?.hp as number);
  expect(after?.xp).toBe(8);
  expect(player.state.bag).toEqual({ 'minor-potion': 1, 'kings-blade': 1 });
});

test('the dummy is there for whoever wants to practise', async ({ page }) => {
  const player = await Player.begin(page);
  await player.visit('brannoc', 'I know how to fight');
  expect(player.battles).toBe(0);
  const { party, bag } = player.state;
  await player.visit('smithy-dummy');
  expect(player.battles).toBe(2);
  expect(player.state.party).toEqual(party);
  expect(player.state.bag).toEqual(bag);
});
