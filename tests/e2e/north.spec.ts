import { expect, test } from '@playwright/test';

import { ordersFor } from '../../tools/play/tactics';
import { comeBack, flags, ready } from './party';
import { content, Player } from './player';

const party = (level: number) => [
  ready('rowan', level, { weapon: 'dawnbrand-noon', armour: 'rime-mail', shield: 'floe-shield' }),
  ready('wren', level, { weapon: 'rimewood-bow', armour: 'reindeer-coat', shield: 'floe-shield' }),
  ready('osric', level, { weapon: 'narwhal-staff', armour: 'reindeer-coat', shield: 'floe-shield' }),
  ready('tamsin', level, { weapon: 'aurora-rod', armour: 'reindeer-coat', shield: 'floe-shield' }),
];

const AFTER_THE_DESERT = {
  ...flags('has-blade', 'dragon-landed', 'king-cursed', 'knows-dawnbrand', 'has-heart', 'dawnbrand-mended', 'sent-east', 'wren-joined', 'names-back', 'chapter-three'),
  ...flags('saw-the-sea', 'saw-saltwick', 'met-osric', 'osric-joined', 'light-burns', 'ship-yours', 'sailed'),
  ...flags('saw-dunmarrow', 'dunmarrow-open', 'chapter-four', 'tamsin-joined', 'tamsin-told', 'beat-ironmaw', 'miners-home'),
  ...flags('beat-sphinx', 'noon-struck', 'dawnbrand-noon', 'asked-north'),
};
const IN_THE_NORTH = {
  ...AFTER_THE_DESERT,
  ...flags('ice-broken', 'saw-north-ice', 'saw-north-sea', 'saw-frostgate', 'heard-of-isvarra', 'on-the-list'),
  ...flags('tamsins-room', 'met-hjalmar', 'gate-north-open', 'saw-snowfield', 'saw-glacier', 'saw-sleepers', 'saw-ice'),
};

test('the ice breaks in the night, and the Homeward sails north', async ({ page }) => {
  test.setTimeout(150_000);
  const player = await Player.resume(page, {
    chapter: 4,
    position: { mapId: 'saltwick', x: 18, y: 18, facing: 'up' },
    flags: AFTER_THE_DESERT,
    party: party(36),
    untilBattle: 999,
  });
  // First she says that there is no way, and then she offers a bed.
  await player.visit('tarn-aboard');
  expect(player.state.chapter).toBe(5);
  expect((await player.heard()).join(' ')).toContain('From the queen!');
  await player.visit('gangway');
  await player.visit('frostgate-shrine');
  expect(player.state.position.mapId).toBe('frostgate');
  await comeBack(page, player, 'Frostgate');
});

test('the party slides through a room, and fire opens the way', async ({ page }) => {
  test.setTimeout(150_000);
  const player = await Player.resume(page, {
    chapter: 5,
    position: { mapId: 'glacier-one', x: 30, y: 36, facing: 'up' },
    flags: IN_THE_NORTH,
    party: party(36),
    untilBattle: 999,
  });
  await player.visit('brazier-one');
  expect(player.state.flags['brazier-one']).toBe(true);
  await comeBack(page, player, 'The Glacier');
  // One fire is not enough for the second door.
  await player.visit('door-brazier-two');
  await player.visit('brazier-two');
  await player.walkTo('glacier-two');
  expect((await player.heard()).join(' ')).toContain('Deeper in the Ice');
});

test('Isvarra freezes somebody, and lets go of everybody', async ({ page }) => {
  test.setTimeout(360_000);
  const player = await Player.resume(page, {
    chapter: 5,
    position: { mapId: 'isvarras-hall', x: 12, y: 12, facing: 'up' },
    flags: { ...IN_THE_NORTH, ...flags('saw-liv', 'saw-quiet', 'found-isvarra') },
    party: party(43),
    bag: { 'great-potion': 5, 'hot-stone': 5, 'waking-salts': 2 },
    gold: 100,
  });
  let mostFrozen = 0;
  player.plan = (state) => {
    const frozen = state.battle?.conditions.filter((conditions) => conditions.frozen !== undefined) ?? [];
    mostFrozen = Math.max(mostFrozen, frozen.length);
    return ordersFor(content, state);
  };
  await player.visit('isvarra');
  expect(player.state.flags['beat-isvarra']).toBe(true);
  expect(mostFrozen).toBeGreaterThan(0);
  const heard = (await player.heard()).join(' ');
  expect(heard).toContain('is frozen solid!');
  expect(heard).toContain('has thawed.');
  await player.visit('isvarra-after');
  expect(player.state.bag['name-letter']).toBe(1);
  await player.visit('ever-ice');
  await comeBack(page, player, "Isvarra's Hall");
  await player.visit('ice-way-out');
  expect(player.state.position.mapId).toBe('snowfield');
  player.destination = 'aldercrest';
  await player.visit('snowfield-shrine', 1);
  await player.visit('queen-after');
  expect(player.state.flags['king-steady']).toBe(true);
});
