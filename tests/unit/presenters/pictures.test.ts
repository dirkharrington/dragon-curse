import { describe, expect, it } from 'vitest';

import type { Enemy } from '../../../src/core/battle/battle';
import { battlePictures, looksOf, mapPictures } from '../../../src/game/presenters/pictures';
import { buildAllEnemies } from '../../../tools/art/allEnemies';
import { buildContent } from '../../../tools/content/build';

const content = buildContent();
const enemies = Object.values(content.enemies);

describe('looksOf', () => {
  it('knows every way in which an enemy can fight', () => {
    expect(looksOf({ id: 'rat' })).toEqual(['rat']);
    expect(looksOf({ id: 'rat-again', drawnAs: 'rat' })).toEqual(['rat']);
    expect(looksOf({ id: 'maw', plates: { count: 2, blows: 1, blocks: 0.1, hastens: 0 } })).toEqual(['maw', 'maw-0', 'maw-1']);
    expect(looksOf(content.enemies['nameless'] as Enemy)).toEqual(
      ['nameless', 'nameless-scholar', 'nameless-feathers', 'nameless-feathers-high', 'nameless-small'],
    );
    const flying = enemies.find(({ phases }) => phases?.list.some(({ high }) => high !== undefined)) as Enemy;
    expect(looksOf(flying)).toEqual([flying.id, `${flying.id}-high`]);
  });

  it('names pictures that somebody has drawn, and leaves none of them out', () => {
    const drawn = new Set(Object.keys(buildAllEnemies()));
    // Whoever only helps is never seen.
    const looks = new Set(enemies.filter(({ id, drawnAs = id }) => drawn.has(drawnAs)).flatMap(looksOf));
    expect(looks).toEqual(drawn);
  });
});

describe('battlePictures', () => {
  it('are what is behind a battle, and every look of everybody in it once', () => {
    const foes = ['cellar-rat', 'cellar-rat', 'ironmaw'];
    expect(battlePictures(content, { foes, background: 'cellar', canFlee: true })).toEqual([
      'backdrop/cellar',
      'enemy/cellar-rat',
      ...['enemy/ironmaw', 'enemy/ironmaw-0', 'enemy/ironmaw-1', 'enemy/ironmaw-2', 'enemy/ironmaw-3'],
    ]);
  });

  it('are those of everybody who comes later as well', () => {
    const more = [['flour-moth'], ['cellar-rat', 'gnawbrand']];
    const formation = { foes: ['cellar-rat'], more, background: 'cellar', canFlee: false };
    expect(battlePictures(content, formation)).toEqual([
      'backdrop/cellar',
      ...['enemy/cellar-rat', 'enemy/flour-moth', 'enemy/gnawbrand'],
    ]);
  });
});

describe('mapPictures', () => {
  it('counts what is not there yet as well', () => {
    const props = [
      { prop: 'oak', x: 1, y: 1, when: [] },
      { prop: 'gate', x: 2, y: 1, when: [{ flag: 'later', isSet: true }] },
    ];
    expect(mapPictures({ props })).toEqual(['prop/oak', 'prop/gate']);
  });
});
