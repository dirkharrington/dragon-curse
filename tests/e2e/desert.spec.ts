import { expect, test } from '@playwright/test';

import { ordersFor } from '../../tools/play/tactics';
import { comeBack, flags, ready } from './party';
import { content, Player } from './player';

const party = (level: number) => [
  ready('rowan', level, { weapon: 'dawnbrand', armour: 'jackal-plate', shield: 'sand-buckler' }),
  ready('wren', level, { weapon: 'sirocco-bow', armour: 'dune-cloak', shield: 'boiler-plate' }),
  ready('osric', level, { weapon: 'hour-staff', armour: 'dune-cloak', shield: 'boiler-plate' }),
  ready('tamsin', level, { weapon: 'sun-prism', armour: 'dune-cloak', shield: 'sand-buckler' }),
];

const IN_THE_DESERT = {
  ...flags('has-blade', 'king-cursed', 'dawnbrand-mended', 'wren-joined', 'names-back', 'chapter-three'),
  ...flags('saw-the-sea', 'saw-saltwick', 'met-osric', 'osric-joined', 'light-burns', 'ship-yours', 'sailed'),
  ...flags('saw-dunmarrow', 'dunmarrow-open', 'chapter-four', 'tamsin-joined', 'mine-open', 'saw-carts'),
  ...flags('beat-ironmaw', 'read-wall', 'miners-home', 'sand-open', 'first-sand', 'heard-of-sunsteel'),
};
const IN_THE_TEMPLE = {
  ...IN_THE_DESERT,
  ...flags('heard-of-wind', 'stone-one', 'stone-two', 'stone-three', 'saw-storm', 'wind-called', 'saw-glass'),
  ...flags('first-hours', 'found-asking-place', 'met-sphinx'),
};

test('the wind lies down when somebody calls it by its name', async ({ page }) => {
  test.setTimeout(120_000);
  const player = await Player.resume(page, {
    chapter: 4,
    position: { mapId: 'desert', x: 34, y: 43, facing: 'down' },
    flags: { ...IN_THE_DESERT, ...flags('heard-of-wind', 'stone-one', 'stone-two', 'stone-three') },
    party: party(32),
    untilBattle: 99,
  });
  // The name is said wrong first, and the wind goes on howling.
  await player.visit('storm-3', 1);
  expect(player.state.flags['wind-called']).toBeUndefined();
  await player.walkTo('desert', ({ y }) => y === 45);
  await player.visit('storm-3');
  expect(player.state.flags['wind-called']).toBe(true);
  expect((await player.heard()).join(' ')).toContain('Rowan: Selima.');
  await comeBack(page, player, 'The Long Sand');
  await player.walkTo('glass-dunes');
});

test('a mirror opens one door and shuts another', async ({ page }) => {
  const player = await Player.resume(page, {
    chapter: 4,
    position: { mapId: 'qasr-upper', x: 21, y: 17, facing: 'up' },
    flags: IN_THE_TEMPLE,
    party: party(32),
    untilBattle: 99,
  });
  const isBehind = (door: string): boolean => {
    const spots = content.maps['qasr-upper']?.spots ?? [];
    return spots.some(({ id, when }) => id.startsWith(door) && when.every(({ flag, isSet }) => (player.state.flags[flag] === true) === isSet));
  };
  expect(isBehind('door-4-9')).toBe(false);
  expect(isBehind('door-37-9')).toBe(true);
  await player.visit('mirror-one');
  expect(isBehind('door-4-9')).toBe(true);
  // The mirrors stay as they are while the page is closed.
  await comeBack(page, player, 'The Hall of Hours');
  await player.visit('mirror-three');
  expect(isBehind('door-37-9')).toBe(false);
});

test('the Sphinx asks, and Dawnbrand is mended at noon', async ({ page }) => {
  test.setTimeout(360_000);
  const player = await Player.resume(page, {
    chapter: 4,
    position: { mapId: 'sphinx-hall', x: 13, y: 12, facing: 'up' },
    flags: IN_THE_TEMPLE,
    party: party(38),
    bag: { 'strong-potion': 6, 'waking-salts': 2, sunsteel: 6, heartwood: 9, 'old-steel': 9 },
    gold: 4000,
  });
  // The first answer is wrong, and all the others are right.
  let asked = 0;
  player.solve = ({ answers, right }) => {
    asked += 1;
    return asked === 1 ? (right + 1) % answers.length : right;
  };
  player.plan = (state) => ordersFor(content, state);
  await player.visit('sphinx-2');
  expect(player.state.flags['beat-sphinx']).toBe(true);
  const heard = (await player.heard()).join(' ');
  expect(heard).toContain('the letter on her forehead flares up!');
  expect(asked).toBeGreaterThan(1);
  await player.visit('sphinx-2');
  expect(player.state.bag['name-letter']).toBe(1);
  await player.visit('noon-anvil-1');
  expect(player.state.party[0]?.gear.weapon?.itemId).toBe('dawnbrand-noon');
  expect((await player.heard()).join(' ')).toContain('Four years ago. I was his pupil.');
  await player.visit('noon-way-out');
  expect(player.state.position.mapId).toBe('glass-dunes');
  await comeBack(page, player, 'The Sea of Glass');
});
