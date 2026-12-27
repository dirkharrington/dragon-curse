import { buildBosses } from './bosses';
import { buildCoastEnemies } from './coastEnemies';
import { buildEnemies } from './enemies';
import { buildIceEnemies } from './iceEnemies';
import { buildPeakEnemies } from './peakEnemies';
import { buildMineEnemies } from './mineEnemies';
import type { Canvas } from './canvas';
import { buildTempleEnemies } from './templeEnemies';
import { buildWoodEnemies } from './woodEnemies';

/** Everybody who can be met in a battle, chapter by chapter. */
export function buildAllEnemies(): Record<string, Canvas> {
  return {
    ...buildEnemies(),
    ...buildWoodEnemies(),
    ...buildCoastEnemies(),
    ...buildMineEnemies(),
    ...buildTempleEnemies(),
    ...buildIceEnemies(),
    ...buildPeakEnemies(),
    ...buildBosses(),
  };
}
