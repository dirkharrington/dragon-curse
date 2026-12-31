import type { ArtFacts } from '../content/validate';
import { buildAllEnemies } from './allEnemies';
import { AWARD_NAMES } from './awardArt';
import { buildBackdrops } from './backdrops';
import { CHARACTER_NAMES } from './characters';
import { GLYPHS } from './font';

/** What has been drawn, for checking the content against it. */
export function artFacts(): ArtFacts {
  return {
    characterSprites: new Set(CHARACTER_NAMES),
    enemyPictures: new Set(Object.keys(buildAllEnemies())),
    backgrounds: new Set(Object.keys(buildBackdrops())),
    glyphs: new Set(GLYPHS.keys()),
    awards: new Set(AWARD_NAMES),
  };
}
