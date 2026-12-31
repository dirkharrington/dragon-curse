import { expect, test, type Browser, type CDPSession, type Page } from '@playwright/test';

import type { GameState } from '../../src/core/state/state';
import { kept } from '../helpers/spire';
import { bytesInCard, picturesAtRest, watchCard } from './card';
import { content, Player } from './player';

/** How many times to measure everything. Times differ from computer to computer, so somebody has to ask for them. */
const ROUNDS = Number(process.env['SPEED'] ?? 0);
/** Another build to measure, such as an older version. */
const ADDRESS = process.env['ADDRESS'];
/** A slow phone: this computer with its processor slowed down as many times. */
const SLOWER = 6;
/** Until the browser has got used to the program, in milliseconds. */
const SETTLE_MS = 2500;
const WATCH_MS = 2500;
const KEY = { delay: 60 };
const MEGABYTE = 1_000_000;

const HOUSE: GameState['position'] = { mapId: 'smithy', x: 5, y: 5, facing: 'down' };
const VILLAGE: GameState['position'] = { mapId: 'hearthmere', x: 14, y: 14, facing: 'down' };
/** A step to the right leads to another part of the world. */
const BORDER: GameState['position'] = { mapId: 'vale', x: 58, y: 22, facing: 'right' };
/** A step to the right, and creatures come. */
const CELLAR: GameState['position'] = { mapId: 'mill-cellar', x: 3, y: 4, facing: 'right' };

/** The end of the wooden floor of an inn. A step more, and somebody has walked far enough for an award. */
const LONG_WALK = { position: { mapId: 'inn', x: 3, y: 5, facing: 'down' }, steps: 9_999 } as const;
/** How long an award has something to show, in milliseconds. */
const SHOW_MS = 4500;

const readings = new Map<string, number[]>();
const note = (name: string, value: number): void => {
  readings.set(name, [...(readings.get(name) ?? []), value]);
};

/** The one in the middle, which a single slow moment cannot change. */
const middle = (values: readonly number[]): number =>
  [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;

interface Visit {
  readonly page: Page;
  readonly devtools: CDPSession;
}

/** A visit by somebody who has never been here, with a clock in every frame. */
const visit = async (browser: Browser, look: (visit: Visit) => Promise<void>): Promise<void> => {
  const context = await browser.newContext({
    reducedMotion: 'no-preference',
    ...(ADDRESS === undefined ? {} : { baseURL: ADDRESS }),
  });
  const page = await context.newPage();
  await watchCard(page);
  await page.addInitScript(() => {
    const frames: number[] = [];
    const clock = { title: 0, spoken: 0, pressed: 0 };
    Object.assign(window, { frames, clock });
    document.addEventListener('DOMContentLoaded', () => {
      new MutationObserver(() => {
        clock.spoken = performance.now();
        clock.title ||= clock.spoken;
      }).observe(document.querySelector('#spoken') as Element, { childList: true });
      document.addEventListener('keydown', () => {
        clock.pressed = performance.now();
      });
    });
    const ask = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (draw) =>
      ask((time) => {
        const start = performance.now();
        draw(time);
        frames.push(performance.now() - start);
      });
  });
  const devtools = await context.newCDPSession(page);
  await devtools.send('Performance.enable');
  await look({ page, devtools });
  await context.close();
};

const slowDown = (devtools: CDPSession, rate = SLOWER): Promise<unknown> =>
  devtools.send('Emulation.setCPUThrottlingRate', { rate });

const metric = async (devtools: CDPSession, wanted: string): Promise<number> => {
  const { metrics } = await devtools.send('Performance.getMetrics');
  return metrics.find(({ name }) => name === wanted)?.value ?? 0;
};

/** Which part of the time the processor of a slow phone has something to do. */
const busy = async (name: string, { page, devtools }: Visit): Promise<void> => {
  await page.waitForTimeout(SETTLE_MS);
  await slowDown(devtools);
  await page.waitForTimeout(WATCH_MS / 5);
  const before = await metric(devtools, 'TaskDuration');
  const start = Date.now();
  await page.waitForTimeout(WATCH_MS);
  const spent = (await metric(devtools, 'TaskDuration')) - before;
  note(`Processor busy, ${name} (%)`, (spent * 100_000) / (Date.now() - start));
  await slowDown(devtools, 1);
};

/** The longest frame while something happens. */
const pause = async (name: string, page: Page, act: () => Promise<void>): Promise<void> => {
  const reset = (): Promise<void> =>
    page.evaluate(() => {
      (window as unknown as { frames: number[] }).frames.length = 0;
    });
  await reset();
  await act();
  await page.waitForTimeout(250);
  const longest = await page.evaluate(() => Math.max(...(window as unknown as { frames: number[] }).frames));
  note(`Longest frame, ${name} (ms)`, longest);
};

/** How long it takes from the step to the right until the page says something. */
const wait = async (name: string, page: Page, says: string): Promise<void> => {
  await page.keyboard.press('ArrowRight', { delay: 300 });
  await expect(page.locator('#spoken')).toContainText(says);
  const ms = await page.evaluate(() => {
    const { spoken, pressed } = (window as unknown as { clock: Record<'spoken' | 'pressed', number> }).clock;
    return spoken - pressed;
  });
  note(`From the step until ${name} (ms)`, ms);
};

/** How much memory is used and thrown away again in every frame. */
const garbage = async (name: string, { page, devtools }: Visit, act: () => Promise<void>): Promise<void> => {
  await page.evaluate(() => {
    (window as unknown as { frames: number[] }).frames.length = 0;
  });
  await devtools.send('HeapProfiler.startSampling', {
    samplingInterval: 4096,
    includeObjectsCollectedByMajorGC: true,
    includeObjectsCollectedByMinorGC: true,
  });
  await act();
  const { profile } = await devtools.send('HeapProfiler.stopSampling');
  const sizeOf = ({ selfSize, children }: typeof profile.head): number =>
    selfSize + children.reduce((sum, child) => sum + sizeOf(child), 0);
  const frames = await page.evaluate(() => (window as unknown as { frames: number[] }).frames.length);
  note(`Garbage in every frame, ${name} (KB)`, sizeOf(profile.head) / frames / 1000);
};

const walkAbout = async (page: Page): Promise<void> => {
  for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp']) {
    await page.keyboard.press(key, { delay: 600 });
  }
};

test('how fast the game is', async ({ browser }) => {
  test.skip(ROUNDS === 0, 'SPEED says how many times to measure');
  test.setTimeout(ROUNDS * 120_000);
  const secrets = kept(content, 'release-1-secrets');

  for (let round = 0; round < ROUNDS; round += 1) {
    await visit(browser, async ({ page, devtools }) => {
      await slowDown(devtools);
      await Player.open(page, '/');
      const title = await page.evaluate(() => (window as unknown as { clock: { title: number } }).clock.title);
      note('Until the title screen (ms)', title);
      await slowDown(devtools, 1);
      await devtools.send('HeapProfiler.collectGarbage');
      note('Memory of the program (MB)', (await metric(devtools, 'JSHeapUsedSize')) / MEGABYTE);
    });

    await visit(browser, async (here) => {
      const { page } = here;
      await Player.resume(page, { ...secrets, position: HOUSE });
      note('Pictures in the graphics card (MB)', (await bytesInCard(page)) / MEGABYTE);
      await busy('in a house', here);
      note('Pictures in a second, in a house', await picturesAtRest(page));
      await page.keyboard.press('Escape', KEY);
      await busy('with the menu open', here);
      note('Pictures in a second, with the menu open', await picturesAtRest(page));
    });

    await visit(browser, async ({ page, devtools }) => {
      await Player.resume(page, { ...secrets, position: HOUSE });
      await slowDown(devtools);
      await pause('opening the menu for the first time', page, () => page.keyboard.press('Escape', KEY));
      await pause('opening the items for the first time', page, () => page.keyboard.press('Enter', KEY));
      for (let press = 0; press < 5; press += 1) {
        await pause('moving a cursor', page, () => page.keyboard.press('ArrowDown', KEY));
      }
      await page.keyboard.press('Escape', KEY);
      for (let turn = 0; turn < 4; turn += 1) {
        await pause('closing the menu', page, () => page.keyboard.press('Escape', KEY));
        await pause('opening the menu again', page, () => page.keyboard.press('Escape', KEY));
      }
    });

    await visit(browser, async (here) => {
      await Player.resume(here.page, { ...secrets, position: VILLAGE });
      await busy('in the village', here);
      note('Pictures in a second, in the village', await picturesAtRest(here.page));
      await garbage('walking', here, () => walkAbout(here.page));
    });

    await visit(browser, async ({ page, devtools }) => {
      await Player.resume(page, { ...secrets, position: BORDER, untilBattle: 99 });
      await slowDown(devtools);
      await wait('another part of the world is there', page, 'Thornwood');
    });

    await visit(browser, async ({ page, devtools }) => {
      await Player.resume(page, { ...secrets, position: CELLAR, untilBattle: 1 });
      await slowDown(devtools);
      await wait('a battle is there', page, 'Attack');
      note('Pictures in the graphics card, in a battle (MB)', (await bytesInCard(page)) / MEGABYTE);
    });

    await visit(browser, async ({ page, devtools }) => {
      const player = await Player.resume(page, LONG_WALK, {}, 'proven');
      await page.waitForTimeout(SETTLE_MS);
      await slowDown(devtools);
      await pause('an award', page, async () => {
        await player.step('down');
        await page.waitForTimeout(SHOW_MS);
      });
    });

    await visit(browser, async ({ page, devtools }) => {
      await Player.award(page, []);
      await Player.resume(page, { ...secrets, position: HOUSE });
      await slowDown(devtools);
      await pause('many awards at once', page, async () => {
        await expect(page.locator('#spoken')).toContainText('awards', { timeout: 10_000 });
        await page.waitForTimeout(SHOW_MS);
      });
      await page.waitForTimeout(SETTLE_MS);
      note('Pictures in a second, after many awards', await picturesAtRest(page));
    });
  }

  const lines = [...readings].map(([name, values]) => {
    const numbers = [middle(values), Math.min(...values), Math.max(...values)];
    return `| ${name} | ${numbers.map((value) => value.toFixed(1)).join(' | ')} |`;
  });
  console.log(['| What | Middle | Lowest | Highest |', '|---|---|---|---|', ...lines].join('\n'));
});
