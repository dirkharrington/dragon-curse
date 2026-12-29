import { describe, expect, it, vi } from 'vitest';
import type { ViteDevServer } from 'vite';

import { buildContent, indexById, mergeTables } from '../../../tools/content/build';
import { contentPlugin } from '../../../tools/vite/contentPlugin';

describe('buildContent', () => {
  it('reads the real files', () => {
    const content = buildContent();
    expect(Object.keys(content.maps)).toContain('hearthmere');
    expect(content.scripts['opening']?.length).toBeGreaterThan(0);
    expect(content.songs['title']?.loop).toBe(true);
    expect(content.sounds['cursor']?.loop).toBe(false);
  });

  it('refuses two things of one name', () => {
    expect(() => mergeTables([{ a: 1 }, { b: 2 }, { a: 3 }], 'things')).toThrow(
      'There are two things called "a"',
    );
    expect(() => indexById([{ id: 'a' }, { id: 'a' }], 'things')).toThrow('two things called "a"');
  });
});

describe('contentPlugin', () => {
  const plugin = contentPlugin();
  const resolve = plugin.resolveId as (id: string) => string | null;
  const load = plugin.load as (id: string) => Promise<string | null>;

  it('answers only to its own name', async () => {
    expect(resolve('./other')).toBeNull();
    expect(await load('./other')).toBeNull();
  });

  it('hands the content over as a module', async () => {
    const id = resolve('virtual:content') as string;
    const source = (await load(id)) as string;
    const run = (await import(/* @vite-ignore */ `data:text/javascript,${encodeURIComponent(source)}`)) as { default: unknown };
    expect(run.default).toEqual(buildContent());
  });

  it('reloads the page when a content file changes', () => {
    let onChange: (file: string) => void = () => undefined;
    const invalidateModule = vi.fn();
    const send = vi.fn();
    const getModuleById = vi.fn().mockReturnValueOnce(undefined).mockReturnValue({});
    const server = {
      watcher: {
        on: (_event: string, listener: typeof onChange) => {
          onChange = listener;
        },
      },
      moduleGraph: { getModuleById, invalidateModule },
      ws: { send },
    };
    (plugin.configureServer as (server: ViteDevServer) => void)(server as unknown as ViteDevServer);
    const folder = new URL('../../../src/content/', import.meta.url).pathname;

    onChange('/elsewhere/a.yaml');
    onChange(`${folder}items.ts`);
    expect(send).not.toHaveBeenCalled();

    onChange(`${folder}maps/inn.yaml`);
    expect(invalidateModule).not.toHaveBeenCalled();
    onChange(`${folder}maps/inn.yaml`);
    expect(invalidateModule).toHaveBeenCalledOnce();
    expect(send).toHaveBeenCalledTimes(2);
  });
});
