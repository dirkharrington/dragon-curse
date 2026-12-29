import { join } from 'node:path';

import type { Plugin } from 'vite';

const ENTRY = join(import.meta.dirname, '../../node_modules/phaser/src/phaser-no-physics.js');

/** The parts of Phaser that its own builder can leave out, and whether the game needs them. */
const PARTS = {
  WEBGL_RENDERER: true,
  /** For browsers that may not use the graphics card. */
  CANVAS_RENDERER: true,
  WEBGL_DEBUG: false,
  PLUGIN_CAMERA3D: false,
  PLUGIN_FBINSTANT: false,
  /** The game has its own synthesiser. */
  FEATURE_SOUND: false,
};

/**
 * Builds Phaser from its sources, without physics and everything else that the game never
 * uses. That saves the player a tenth of the program.
 */
export function smallPhaser(): Plugin {
  const define: Record<string, string> = { global: 'globalThis' };
  for (const [name, isNeeded] of Object.entries(PARTS)) {
    // Phaser asks for them in both ways.
    define[name] = String(isNeeded);
    define[`typeof ${name}`] = String(isNeeded);
  }
  return {
    name: 'dragon-curse-small-phaser',
    config: () => ({
      define,
      resolve: { alias: [{ find: /^phaser$/, replacement: ENTRY }] },
      // Only used for looking into the graphics card, which was left out above.
      build: { rolldownOptions: { external: ['phaser3spectorjs'] } },
      // While testing, libraries are built on their own.
      optimizeDeps: { rolldownOptions: { transform: { define } } },
    }),
  };
}
