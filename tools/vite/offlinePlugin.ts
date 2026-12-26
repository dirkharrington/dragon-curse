import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

import { build, type Plugin } from 'vite';

import type { Build } from '../../src/platform/offline.ts';

/** The name of the worker in the finished game. `src/main.ts` asks for it. */
export const WORKER = 'offline.js';

const SOURCE = join(import.meta.dirname, '../../src/worker.ts');

const sum = (content: Buffer | string): string =>
  createHash('sha256').update(content).digest('base64');

/** Every file of a finished game except the worker itself, with what must be in it. */
export function listBuild(folder: string): Build {
  const files = readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(folder, join(entry.parentPath, entry.name)).split(sep).join('/'))
    .filter((path) => path !== WORKER)
    .sort()
    .map((path) => ({
      path: path === 'index.html' ? '' : path,
      integrity: `sha256-${sum(readFileSync(join(folder, path)))}`,
    }));
  return { version: sum(JSON.stringify(files)).slice(0, 12), files };
}

/**
 * Adds the worker to a finished game. It is built on its own, because browsers
 * want a worker in one file and the game would otherwise share parts with it.
 */
export async function addWorker(folder: string): Promise<void> {
  await build({
    configFile: false,
    publicDir: false,
    logLevel: 'error',
    define: { __BUILD__: JSON.stringify(listBuild(folder)) },
    build: {
      target: 'es2023',
      outDir: folder,
      emptyOutDir: false,
      rolldownOptions: {
        input: SOURCE,
        output: { format: 'iife', entryFileNames: WORKER },
      },
    },
  });
}

/** Lets the finished game be kept on the device, so that it can be played offline. */
export function offlinePlugin(): Plugin {
  return {
    name: 'dragon-curse-offline',
    apply: 'build',
    enforce: 'post',
    // Only now is every file where it will be, those of public/ included.
    async writeBundle({ dir }) {
      await addWorker(dir as string);
    },
  };
}
