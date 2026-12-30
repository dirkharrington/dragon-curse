import { join } from 'node:path';

import { runnerImport, type HtmlTagDescriptor, type Plugin } from 'vite';

import type { GameContent } from '../../src/content/types';
import type * as Builder from '../content/build';

const NAME = 'virtual:content';
const RESOLVED = `\0${NAME}`;
const ROOT = join(import.meta.dirname, '../..');
const CONTENT_DIR = join(ROOT, 'src/content');
const LOADER = join(ROOT, 'src/platform/parts.ts');

/** What goes into which file of the finished game. Browsers read data several times as fast as a program. */
const partsOf = ({ maps, songs, sounds, ...story }: GameContent): Readonly<Record<string, object>> => ({
  maps: { maps },
  story,
  music: { songs, sounds },
});

/**
 * Lets the game load its content files, read and checked, with `virtual:content`. The finished
 * game has them in files of their own, and the page asks for those together with the program.
 */
export function contentPlugin(): Plugin {
  let isBuild = false;
  let files: readonly string[] = [];
  return {
    name: 'dragon-curse-content',
    configResolved({ command }) {
      isBuild = command === 'build';
    },
    resolveId: (id) => (id === NAME ? RESOLVED : null),
    async load(id) {
      if (id !== RESOLVED) {
        return null;
      }
      const { module } = await runnerImport<typeof Builder>(join(ROOT, 'tools/content/build.ts'), {
        configFile: false,
      });
      const content = module.buildContent();
      if (!isBuild) {
        const text = JSON.stringify(JSON.stringify(content));
        return `const content = JSON.parse(${text});\nexport default () => Promise.resolve(content);`;
      }
      // Their names change with what is in them, so a new program never meets an old story.
      files = Object.entries(partsOf(content)).map(([name, part]) =>
        this.emitFile({ type: 'asset', name: `${name}.json`, source: JSON.stringify(part) }),
      );
      const addresses = files.map((file) => `import.meta.ROLLUP_FILE_URL_${file}`).join(', ');
      return [
        `import { loadParts } from ${JSON.stringify(LOADER)};`,
        `export default () => loadParts([${addresses}], (file) => fetch(file));`,
      ].join('\n');
    },
    generateBundle() {
      files = files.map((file) => this.getFileName(file));
    },
    transformIndexHtml: {
      order: 'post',
      handler: () =>
        isBuild
          ? files.map((file): HtmlTagDescriptor => ({
              tag: 'link',
              attrs: { rel: 'preload', as: 'fetch', crossorigin: true, href: `./${file}` },
              injectTo: 'head',
            }))
          : [],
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
