import { mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';

import { describe, expect, it } from 'vitest';

import { PALETTE } from '../../../src/content/palette';
import { drawIcon } from '../../../tools/art/icon';
import { buildArt } from '../../../tools/art/build';
import { fromPng } from '../../../tools/art/png';
import { addWorker, listBuild, offlinePlugin, WORKER } from '../../../tools/vite/offlinePlugin';

const ROOT = new URL('../../..', import.meta.url).pathname;

const finishedGame = (): string => {
  const folder = mkdtempSync(join(tmpdir(), 'dragon-curse-'));
  mkdirSync(join(folder, 'assets'));
  writeFileSync(join(folder, 'index.html'), '<!doctype html>');
  writeFileSync(join(folder, 'assets/tiles.json'), '{}');
  return folder;
};

describe('listBuild', () => {
  it('names every file with the sum of what is in it', () => {
    expect(listBuild(finishedGame()).files).toEqual([
      { path: 'assets/tiles.json', integrity: 'sha256-RBNvo1WzZ4oRRq0W9+hknpT7T8If536DEMBg9hyq/4o=' },
      { path: '', integrity: 'sha256-/ibFnpGsjeaUslMdw73Bt/r0cdPX5OAIcK9g9fIol8s=' },
    ]);
  });

  it('gives a new version as soon as one file changes', () => {
    const folder = finishedGame();
    const { version } = listBuild(folder);
    expect(listBuild(finishedGame()).version).toBe(version);
    writeFileSync(join(folder, 'assets/tiles.json'), '[]');
    expect(listBuild(folder).version).not.toBe(version);
  });

  it('leaves out the worker, which cannot keep itself', () => {
    const folder = finishedGame();
    const { version } = listBuild(folder);
    writeFileSync(join(folder, WORKER), 'worker');
    expect(listBuild(folder).version).toBe(version);
  });
});

describe('the finished worker', () => {
  it('is one file that runs on its own and keeps the whole game', async () => {
    const folder = finishedGame();
    const plugin = offlinePlugin();
    await (plugin.writeBundle as (options: { dir: string }) => Promise<void>)({ dir: folder });
    expect(readdirSync(folder).sort()).toEqual(['assets', 'index.html', WORKER]);

    const kept: string[] = [];
    const listeners = new Map<string, (event: object) => void>();
    let answer: Promise<string> = Promise.resolve('');
    const work: Promise<unknown>[] = [];
    const self = {
      registration: { scope: 'https://games.test/dragon-curse/' },
      caches: {
        open: () =>
          Promise.resolve({
            addAll: (requests: Request[]) => {
              kept.push(...requests.map(({ url }) => url));
              return Promise.resolve();
            },
            match: () => Promise.resolve(undefined),
          }),
      },
      fetch: () => Promise.resolve('from the site'),
      skipWaiting: () => Promise.resolve('skipped'),
      addEventListener: (name: string, listener: (event: object) => void) => {
        listeners.set(name, listener);
      },
    };
    runInNewContext(readFileSync(join(folder, WORKER), 'utf8'), { self, Request, URL });
    const waitUntil = (promise: Promise<unknown>): void => {
      work.push(promise);
    };
    listeners.get('install')?.({ waitUntil });
    listeners.get('message')?.({ data: 'take-over', waitUntil });
    expect(await Promise.all(work)).toEqual([undefined, 'skipped']);
    expect(kept).toEqual([
      'https://games.test/dragon-curse/assets/tiles.json',
      'https://games.test/dragon-curse/',
    ]);
    listeners.get('fetch')?.({
      request: new Request('https://games.test/dragon-curse/'),
      respondWith: (promise: Promise<string>) => {
        answer = promise;
      },
    });
    expect(await answer).toBe('from the site');
  });

  it('is made again without anything left of the one before', async () => {
    const folder = finishedGame();
    await addWorker(folder);
    const first = readFileSync(join(folder, WORKER), 'utf8');
    await addWorker(folder);
    expect(readFileSync(join(folder, WORKER), 'utf8')).toBe(first);
  });
});

describe('the game on a home screen', () => {
  const manifest = JSON.parse(readFileSync(join(ROOT, 'public/manifest.webmanifest'), 'utf8')) as {
    start_url: string;
    scope: string;
    theme_color: string;
    background_color: string;
    icons: { src: string; sizes: string; purpose?: string }[];
  };
  const pictures = buildArt('/nowhere', []);

  it('opens from whatever folder it is in', () => {
    expect([manifest.start_url, manifest.scope]).toEqual(['./', './']);
  });

  it('has icons of the sizes it promises', () => {
    for (const { src, sizes } of manifest.icons) {
      const { width, height } = fromPng(pictures.get(src.replace('assets/', '')) as Buffer);
      expect(`${width}x${height}`, src).toBe(sizes);
    }
    expect(manifest.icons.map(({ sizes }) => sizes)).toEqual(['192x192', '512x512', '384x384']);
  });

  it('shows the whole head of the dragon in the circle that no device cuts into', () => {
    const icon = drawIcon(96);
    const outside: string[] = [];
    // The head is in the upper half. The wing begins at the right edge and may be cut.
    for (let y = 0; y < 48; y += 1) {
      for (let x = 0; x < 90; x += 1) {
        const colour = icon.get(x, y) ?? '';
        if (Math.hypot(x - 48, y - 48) > 96 * 0.4 && /fire|bark|stone/.test(colour)) {
          outside.push(`${colour} at ${x}, ${y}`);
        }
      }
    }
    expect(outside).toEqual([]);
  });

  it('is drawn on the colour of the game', () => {
    expect([manifest.theme_color, manifest.background_color]).toEqual([PALETTE.ink, PALETTE.ink]);
  });
});
