import { expect, test } from '@playwright/test';

import { newHero, newPiece, powerOf, xpForLevel, type Hero } from '../../src/core/party/hero';
import type { GameState } from '../../src/core/state/state';
import { content, Player } from './player';

const flags = (...names: readonly string[]): GameState['flags'] =>
  Object.fromEntries(names.map((name) => [name, true]));

/** A hero on a level, rested, in gear that has been upgraded as often. */
const ready = (id: string, level: number, gear: Partial<Hero['gear']>): Hero => {
  const fresh = newHero(content, id);
  const hero = { ...fresh, xp: xpForLevel(level), gear: { ...fresh.gear, ...gear } };
  const { maxHp, maxMp } = powerOf(content, hero);
  return { ...hero, hp: maxHp, mp: maxMp };
};

const rowan = (level: number): Hero =>
  ready('rowan', level, {
    weapon: newPiece('dawnbrand'),
    armour: newPiece('bark-mail'),
    shield: newPiece('round-of-oak'),
  });
const wren = (level: number): Hero =>
  ready('wren', level, { weapon: newPiece('yew-bow'), armour: newPiece('bark-mail') });

const SENT_EAST = flags('has-blade', 'king-cursed', 'dawnbrand-mended', 'sent-east', 'chapter-two');
const TOGETHER = { ...SENT_EAST, ...flags('walked-in-circle', 'wren-joined', 'saw-thornhollow') };
const HIT = { type: 'skill', skillId: 'attack', target: 0 } as const;

test('one gets lost in the forest, and two find the way', async ({ page }) => {
  const player = await Player.resume(page, {
    chapter: 2,
    position: { mapId: 'thornwood', x: 41, y: 10, facing: 'right' },
    flags: SENT_EAST,
    party: [rowan(12)],
    untilBattle: 99,
  });
  await player.visit('wood-loop');
  expect(player.state.position).toMatchObject({ mapId: 'thornwood', x: 7, y: 14 });
  await player.visit('wren');
  expect(player.state.party.map(({ id }) => id)).toEqual(['rowan', 'wren']);
  expect((await player.heard()).join(' ')).toContain('Wren joins');

  // She is still there after the page has been closed, and in the menu as well.
  await player.walkTo('thornwood', ({ x, y }) => x === 9 && y === 12);
  await player.press('Escape', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter', 'Enter');
  await expect(player.spoken).toContainText('Saved.');
  expect(await player.saved('save-1')).toEqual(player.state);
  await page.reload();
  await expect(player.spoken).toHaveText('Continue');
  await player.press('ArrowDown', 'ArrowDown', 'Enter', 'Enter');
  await expect(player.spoken).toHaveText('Thornwood');
  await page.waitForTimeout(900);
  await player.press('Escape', 'ArrowDown', 'Enter');
  await expect(player.spoken).toContainText('Rowan');
  await player.press('ArrowRight');
  await expect(player.spoken).toContainText('Wren');
  await player.press('Escape', 'Escape');
  await player.walkTo('thornwood', ({ x, y }) => x === 9 && y === 9);
});

test('everyone attacks at once, if that is all there is to do', async ({ page }) => {
  const player = await Player.resume(page, {
    chapter: 2,
    position: { mapId: 'thornwood', x: 13, y: 17, facing: 'up' },
    flags: TOGETHER,
    party: [rowan(14), wren(14)],
    untilBattle: 1,
  });
  player.plan = ({ party }) => party.map(() => HIT);
  await player.step('up');
  expect(player.state.battle).toBeNull();
  expect(Object.keys(player.state.beaten)).toHaveLength(1);
  const heard = (await player.heard()).join(' ');
  expect(heard).toContain('Everyone strikes the first enemy still standing.');
  expect(heard).toContain('Rowan attacks!');
  expect(heard).toContain('Wren attacks!');
});

test('Mother Bramble grows back unless she is burned', async ({ page }) => {
  test.setTimeout(180_000);
  const player = await Player.resume(page, {
    chapter: 2,
    position: { mapId: 'oak-roots', x: 14, y: 12, facing: 'up' },
    flags: { ...TOGETHER, ...flags('lamp-west', 'lamp-east', 'thorns-upper', 'lamp-roots') },
    party: [rowan(21), wren(21)],
    bag: { potion: 5, 'waking-salts': 1 },
  });
  const robot = player.plan;
  player.plan = (state) => (state.battle?.round === 1 ? [HIT, HIT] : robot(state));
  await player.visit('bramble');
  expect(player.state.flags).toMatchObject({ 'names-back': true });
  const heard = await player.heard();
  const [grows, burns] = ['Mother Bramble grows back', 'burnt parts of Mother Bramble'].map((words) =>
    heard.findIndex((line) => line.includes(words)),
  );
  expect(grows).toBeGreaterThan(0);
  expect(burns).toBeGreaterThan(grows as number);
  await player.visit('bramble-at-rest-13');
  expect(player.state.bag['name-letter']).toBe(1);
  await player.walkTo('oak-roots', ({ y }) => y === 12);
});

test('the road to chapter 3 leads out of the forest', async ({ page }) => {
  const player = await Player.resume(page, {
    chapter: 2,
    position: { mapId: 'thornhollow', x: 38, y: 16, facing: 'right' },
    flags: { ...TOGETHER, ...flags('names-back', 'sent-to-coast') },
    party: [rowan(17), wren(17)],
  });
  await player.visit('coast-road');
  expect(player.state).toMatchObject({ chapter: 3, flags: { 'chapter-three': true } });
});
