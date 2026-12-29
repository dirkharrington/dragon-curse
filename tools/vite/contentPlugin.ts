import { join } from 'node:path';

import { runnerImport, type Plugin } from 'vite';

import type * as Builder from '../content/build';

const NAME = 'virtual:content';
const RESOLVED = `\0${NAME}`;
const ROOT = join(import.meta.dirname, '../..');
const CONTENT_DIR = join(ROOT, 'src/content');

/** Lets the game import its content files, read and checked, as `virtual:content`. */
export function contentPlugin(): Plugin {
  return {
    name: 'dragon-curse-content',
    resolveId: (id) => (id === NAME ? RESOLVED : null),
    async load(id) {
      if (id !== RESOLVED) {
        return null;
      }
      const { module } = await runnerImport<typeof Builder>(join(ROOT, 'tools/content/build.ts'), {
        configFile: false,
      });
      // Browsers read data several times as fast as they read a program.
      const text = JSON.stringify(module.buildContent());
      return `export default JSON.parse(${JSON.stringify(text)});`;
    },
    configureServer(server) {
      server.watcher.on('change', (file) => {
        if (file.startsWith(CONTENT_DIR) && file.endsWith('.yaml')) {
          const loaded = server.moduleGraph.getModuleById(RESOLVED);
          if (loaded !== undefined) {
            server.moduleGraph.invalidateModule(loaded);
          }
          server.ws.send({ type: 'full-reload' });
        }
      });
    },
  };
}
