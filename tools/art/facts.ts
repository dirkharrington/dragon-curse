import type { ArtFacts } from '../content/validate';
import { buildBackdrops } from './backdrops';
import { buildBosses } from './bosses';
import { CHARACTER_NAMES } from './characters';
import { buildCoastEnemies } from './coastEnemies';
import { buildMineEnemies } from './mineEnemies';
import { buildEnemies } from './enemies';
import { GLYPHS } from './font';
import { buildTempleEnemies } from './templeEnemies';
import { buildWoodEnemies } from './woodEnemies';

/** What has been drawn, for checking the content against it. */
export function artFacts(): ArtFacts {
  return {
    characterSprites: new Set(CHARACTER_NAMES),
    enemyPictures: new Set(Object.keys({ ...buildEnemies(), ...buildBosses(), ...buildWoodEnemies(), ...buildCoastEnemies(), ...buildMineEnemies(), ...buildTempleEnemies() })),
    backgrounds: new Set(Object.keys(buildBackdrops())),
    glyphs: new Set(GLYPHS.keys()),
  };
}
