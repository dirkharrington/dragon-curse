import { expect, test } from '@playwright/test';

import { ordersFor } from '../../tools/play/tactics';
import { comeBack, flags, ready } from './party';
import { content, Player } from './player';

const party = (level: number, forged = 0) => [
  ready('rowan', level, { weapon: 'dawnbrand-noon', armour: 'basalt-plate', shield: 'scale-shield' }, forged),
  ready('wren', level, { weapon: 'cinder-bow', armour: 'keepers-felt', shield: 'scale-shield' }, forged),
  ready('osric', level, { weapon: 'keepers-crook', armour: 'keepers-felt', shield: 'scale-shield' }, forged),
  ready('tamsin', level, { weapon: 'obsidian-rod', armour: 'keepers-felt', shield: 'scale-shield' }, forged),
];

const AFTER_THE_ICE = {
  ...flags('has-blade', 'dragon-landed', 'king-cursed', 'knows-dawnbrand', 'has-heart', 'dawnbrand-mended', 'sent-east', 'wren-joined', 'names-back', 'chapter-three'),
  ...flags('saw-the-sea', 'saw-saltwick', 'met-osric', 'osric-joined', 'light-burns', 'ship-yours', 'sailed'),
  ...flags('saw-dunmarrow', 'dunmarrow-open', 'chapter-four', 'tamsin-joined', 'tamsin-told', 'beat-ironmaw', 'miners-home'),
  ...flags('beat-sphinx', 'noon-struck', 'dawnbrand-noon', 'asked-north', 'ice-broken', 'saw-north-ice', 'saw-north-sea'),
  ...flags('saw-frostgate', 'gate-north-open', 'saw-snowfield', 'saw-glacier', 'beat-isvarra', 'has-ever-ice', 'king-steady', 'asked-pass'),
};
const ON_THE_MOUNTAIN = {
  ...AFTER_THE_ICE,
  ...flags('crossed-pass', 'saw-ash', 'heard-dragon', 'saw-camp', 'met-sigge', 'met-quill', 'met-hadda', 'saw-slopes'),
  ...flags('sluice-one', 'sluice-two', 'saw-gate'),
};

test('over the pass the snow turns to ash, and somebody sells umbrellas', async ({ page }) => {
  test.setTimeout(240_000);
  const player = await Player.resume(page, {
    chapter: 5,
    position: { mapId: 'snowfield', x: 44, y: 22, facing: 'right' },
    flags: AFTER_THE_ICE,
    party: party(38),
    untilBattle: 999,
  });
  await player.walkTo('ash-pass');
  expect(player.state.chapter).toBe(6);
  await player.visit('camp-shrine');
  await player.visit('sigge');
  expect((await player.heard()).join(' ')).toContain('I came up here with forty.');
  await comeBack(page, player, 'The Last Camp');
});

test('the gate of the keepers opens to its tune, and to no other', async ({ page }) => {
  test.setTimeout(150_000);
  const player = await Player.resume(page, {
    chapter: 6,
    position: { mapId: 'ash-slopes', x: 27, y: 12, facing: 'up' },
    flags: ON_THE_MOUNTAIN,
    party: party(40),
    untilBattle: 999,
  });
  await player.visit('gate-moor');
  await player.visit('gate-salt');
  // One wrong note, and it begins again.
  expect(player.state.flags['gate-1']).not.toBe(true);
  for (const bell of ['moor', 'fern', 'amber']) {
    await player.visit(`gate-${bell}`);
  }
  expect(player.state.flags['gate-open']).toBe(true);
  await comeBack(page, player, 'The Slopes of Ashen Peak');
  await player.walkTo('peak-one', ({ y }) => y < 38);
  expect(player.state.flags['saw-halls']).toBe(true);
});

test('the dragon takes off and is brought down, and the sword is made whole', async ({ page }) => {
  test.setTimeout(420_000);
  const player = await Player.resume(page, {
    chapter: 6,
    position: { mapId: 'crater', x: 17, y: 22, facing: 'up' },
    flags: { ...ON_THE_MOUNTAIN, ...flags('gate-open', 'saw-halls', 'stair-open', 'halls-open', 'fire-open', 'found-dragon') },
    // Strong enough to get to the end in a reasonable time. It still has to be brought down.
    party: party(50, 5),
    bag: { 'great-potion': 6, 'strong-potion': 4, 'waking-salts': 2 },
    gold: 100,
  });
  const seen = { high: false, open: false };
  player.plan = (state) => {
    seen.high ||= state.battle?.foes.some(({ lift }) => lift > 0) ?? false;
    seen.open ||= state.battle?.foes.some(({ conditions }) => conditions.bared !== undefined) ?? false;
    return ordersFor(content, state);
  };
  await player.visit('dragon-near-1');
  expect(seen).toEqual({ high: true, open: true });
  const heard = (await player.heard()).join(' ');
  expect(heard).toContain('Its great head comes down, slowly, and the ring goes dark.');
  expect(heard).toContain('He lowers it.');
  expect(player.state.party[0]?.gear.weapon?.itemId).toBe('dawnbrand-whole');
  await comeBack(page, player, 'The Crater');
});

test('a letter of one line finds its way, and brings an answer on two feet', async ({ page }) => {
  test.setTimeout(150_000);
  const player = await Player.resume(page, {
    chapter: 6,
    position: { mapId: 'sefas-house', x: 6, y: 7, facing: 'up' },
    flags: { ...ON_THE_MOUNTAIN, ...flags('cellar-open', 'warm-valley', 'saw-valley', 'met-maud') },
    party: party(40),
    untilBattle: 999,
  });
  await player.visit('sefa');
  expect(player.state.bag['sefas-letter']).toBe(1);
  player.destination = 'hearthmere';
  await player.visit('valley-shrine', 1);
  await player.visit('maud');
  expect(player.state.flags['maud-left']).toBe(true);
  player.destination = 'warm-valley';
  await player.visit('shrine', 1);
  await player.visit('maud-valley');
  expect(player.state.flags['name-done']).toBe(true);
});
