import { describe, expect, it, vi } from 'vitest';

import { loadParts } from '../../../src/platform/parts';

const SITE: Readonly<Record<string, string>> = { 'one.json': '{"maps":[1]}', 'two.json': '{"songs":[2],"sounds":[3]}' };

const ask = (file: string): Promise<Response> =>
  Promise.resolve(new Response(SITE[file] ?? 'nothing', { status: file in SITE ? 200 : 404 }));

describe('loadParts', () => {
  it('puts together what lies in several files', async () => {
    expect(await loadParts(['one.json', 'two.json'], ask)).toEqual({ maps: [1], songs: [2], sounds: [3] });
  });

  it('asks for all of them at once', () => {
    const slow = vi.fn(() => new Promise<Response>(() => undefined));
    void loadParts(['one.json', 'two.json'], slow);
    expect(slow.mock.calls).toEqual([['one.json'], ['two.json']]);
  });

  it('fails if one of them is missing or broken', async () => {
    await expect(loadParts(['one.json', 'three.json'], ask)).rejects.toThrow('"three.json" did not arrive: 404');
    await expect(loadParts(['one.json'], () => Promise.resolve(new Response('{"maps":')))).rejects.toThrow();
    await expect(loadParts(['one.json'], () => Promise.reject(new Error('no connection')))).rejects.toThrow('no connection');
  });
});
