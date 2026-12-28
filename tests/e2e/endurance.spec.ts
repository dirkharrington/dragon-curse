import { expect, test, type CDPSession, type Page } from '@playwright/test';

import { lookup } from '../../src/core/state/lookup';
import type { GameState } from '../../src/core/state/state';
import { terrainAt } from '../../src/core/world/map';
import { travelPlaces, type TravelPlace } from '../../src/core/world/travel';
import { findWay, type Place } from '../../tools/play/way';
import { kept } from '../helpers/spire';
import { content, Player } from './player';

/** How long to play, in minutes. Nobody waits that long every day, so somebody has to ask for it. */
const MINUTES = Number(process.env['LONG_PLAY'] ?? 0);
/** After how many places to go home, where everything is measured. */
const ROUND = 8;
/** How many steps to wait for somebody who wants to fight. */
const PATIENCE = 60;
const PAGES = 6;
/** How long to look when everything is measured, in milliseconds. */
const LOOK_MS = 3000;

/** What the page holds on to, and how much work a picture is. */
interface Reading {
  readonly minutes: number;
  /** Megabytes of memory that are really in use. */
  readonly memory: number;
  readonly nodes: number;
  readonly listeners: number;
  /** Things that lie in the memory of the graphics card. */
  readonly pictures: number;
  readonly buffers: number;
  /** Milliseconds of work for each picture. */
  readonly work: number;
}

/** Counts what the game puts onto the graphics card and takes off again. */
const countPictures = (page: Page): Promise<unknown> =>
  page.addInitScript(() => {
    const live = { Texture: 0, Buffer: 0 };
    Object.assign(window, { live });
    type Prototype = Record<string, (this: unknown, ...given: unknown[]) => unknown>;
    for (const context of [WebGLRenderingContext, WebGL2RenderingContext]) {
      const prototype = context.prototype as unknown as Prototype;
      for (const kind of ['Texture', 'Buffer'] as const) {
        const count = (name: string, by: 1 | -1): void => {
          const known = prototype[name] as Prototype[string];
          prototype[name] = function (...given) {
            live[kind] += by === -1 && given[0] === null ? 0 : by;
            return known.apply(this, given);
          };
        };
        count(`create${kind}`, 1);
        count(`delete${kind}`, -1);
      }
    }
  });

const metricsOf = async (devtools: CDPSession): Promise<ReadonlyMap<string, number>> => {
  const { metrics } = await devtools.send('Performance.getMetrics');
  return new Map(metrics.map(({ name, value }) => [name, value]));
};

const read = async (page: Page, devtools: CDPSession, since: number): Promise<Reading> => {
  // The robot has the page remember everything that is said. That is not the game's fault.
  await page.evaluate(() => {
    (window as unknown as { heard: string[] }).heard.length = 0;
  });
  await devtools.send('HeapProfiler.collectGarbage');
  await devtools.send('HeapProfiler.collectGarbage');
  const before = await metricsOf(devtools);
  const frames = await page.evaluate(
    (ms) =>
      new Promise<number>((resolve) => {
        const end = performance.now() + ms;
        let count = 0;
        const next = (): void => {
          count += 1;
          if (performance.now() < end) requestAnimationFrame(next);
          else resolve(count);
        };
        requestAnimationFrame(next);
      }),
    LOOK_MS,
  );
  const after = await metricsOf(devtools);
  const live = await page.evaluate(() => (window as unknown as { live: Record<string, number> }).live);
  const one = (name: string): number => before.get(name) ?? 0;
  const spent = (name: string): number => (after.get(name) ?? 0) - one(name);
  return {
    minutes: Math.round((Date.now() - since) / 6000) / 10,
    memory: Math.round(one('JSHeapUsedSize') / 10_000) / 100,
    nodes: one('Nodes'),
    listeners: one('JSEventListeners'),
    pictures: live['Texture'] ?? 0,
    buffers: live['Buffer'] ?? 0,
    work: Math.round((spent('TaskDuration') * 100_000) / frames) / 100,
  };
};

/** The shrine that stands in front of the place where a journey ends. */
const shrineAt = ({ position }: GameState): string => {
  const { spots } = lookup(content.maps, position.mapId, 'map');
  const found = spots.find(
    ({ id, x, y }) => id.endsWith('shrine') && Math.abs(x - position.x) + Math.abs(y - position.y) === 1,
  );
  if (found === undefined) {
    throw new Error(`There is no shrine at ${position.mapId}`);
  }
  return found.id;
};

/** Walks up and down where wild creatures live, until one of them comes. Tells whether one did. */
const lookForTrouble = async (player: Player): Promise<boolean> => {
  const { mapId } = player.state.position;
  const map = lookup(content.maps, mapId, 'map');
  const isWild = (place: Place): boolean => map.zones[terrainAt(map, place) ?? ''] !== undefined;
  const isHere = (place: Place): boolean => place.mapId === mapId && isWild(place);
  if (findWay(content, player.state, isHere) === null) {
    return false;
  }
  const { battles } = player;
  for (let steps = 0; steps < PATIENCE && player.battles === battles; steps += 1) {
    const { x, y } = player.state.position;
    await player.walkTo(mapId, (place) => isWild(place) && (place.x !== x || place.y !== y));
  }
  return player.battles > battles;
};

for (const name of ['release-1-story', 'release-1-secrets']) {
  test(`hours of play leave nothing behind: ${name}`, async ({ page }) => {
    test.skip(MINUTES === 0, 'LONG_PLAY says for how many minutes');
    test.setTimeout((MINUTES + 10) * 60_000);
    await countPictures(page);
    const devtools = await page.context().newCDPSession(page);
    await devtools.send('Performance.enable');

    const state = kept(content, name);
    const [home, ...others] = travelPlaces(content, state) as [TravelPlace, ...TravelPlace[]];
    const player = await Player.resume(page, { ...state, position: home.to });
    const start = Date.now();
    const readings: Reading[] = [];
    for (let stop = 0; Date.now() - start < MINUTES * 60_000; stop += 1) {
      player.destination = (others[stop % others.length] as TravelPlace).id;
      await player.visit(shrineAt(player.state), 1);
      const { mapId, x, y } = player.state.position;
      await lookForTrouble(player);
      await player.press('Escape');
      for (let index = 0; index < PAGES; index += 1) {
        await player.press('Enter', 'ArrowDown', 'Escape', 'ArrowDown');
      }
      await player.press('Escape');
      await player.walkTo(mapId, (place) => place.x === x && place.y === y);
      if (stop % ROUND === ROUND - 1) {
        player.destination = home.id;
        await player.visit(shrineAt(player.state), 1);
        readings.push(await read(page, devtools, start));
        console.log(JSON.stringify({ name, ...readings.at(-1), stops: stop + 1, battles: player.battles }));
      }
    }
    // The first round fills what is kept on purpose, such as the maps that have been seen.
    const [, early, ...later] = readings as [Reading, Reading, ...Reading[]];
    const last = later.at(-1) as Reading;
    expect(player.battles).toBeGreaterThan(MINUTES / 2);
    expect(last.memory).toBeLessThan(early.memory * 1.1 + 2);
    expect(last.nodes).toBeLessThanOrEqual(early.nodes + 50);
    expect(last.listeners).toBeLessThanOrEqual(early.listeners + 5);
    expect(last.pictures).toBeLessThanOrEqual(early.pictures + 2);
    expect(last.buffers).toBeLessThanOrEqual(early.buffers + 2);
    expect(last.work).toBeLessThan(early.work * 1.5 + 1);
  });
}
