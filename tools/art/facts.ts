import type { ArtFacts } from '../content/validate';
import { buildBackdrops } from './backdrops';
import { CHARACTER_NAMES } from './characters';
import { buildEnemies } from './enemies';
import { GLYPHS } from './font';

/** What has been drawn, for checking the content against it. */
export function artFacts(): ArtFacts {
  return {
    characterSprites: new Set(CHARACTER_NAMES),
    enemyPictures: new Set(Object.keys(buildEnemies())),
    backgrounds: new Set(Object.keys(buildBackdrops())),
    glyphs: new Set(GLYPHS.keys()),
  };
}
