import { readdirSync, readFileSync } from 'node:fs';

import { describe, expect, it, vi } from 'vitest';

import { LIMITS } from '../../../service/reports';
import { ISSUES } from '../../../src/game/presenters/report';
import { browserName, MOST_WORDS, sendReport, type Report } from '../../../src/platform/reports';

const SERVICE = 'https://reports.example/';
const REPORT: Report = { happened: 'It is dark.', expected: 'Light.', facts: ['Version: 1.4.0'], save: null };

const send = (answer: () => Promise<Response>, isOnline = true): ReturnType<typeof sendReport> =>
  sendReport({ fetch: answer, isOnline: () => isOnline }, SERVICE, ISSUES, REPORT);

const says = (status: number, body: unknown) => () => Promise.resolve(Response.json(body, { status }));

describe('sending a report', () => {
  it('hands the whole report to the service, and nothing about the player', async () => {
    const fetch = vi.fn<typeof globalThis.fetch>(says(201, { url: `${ISSUES}12` }));
    expect(await sendReport({ fetch, isOnline: () => true }, SERVICE, ISSUES, REPORT)).toEqual({
      isSent: true,
      address: `${ISSUES}12`,
    });
    const [address, how] = fetch.mock.calls[0] ?? [];
    expect(address).toBe(SERVICE);
    expect(how).toMatchObject({ method: 'POST', credentials: 'omit' });
    expect(JSON.parse(how?.body as string)).toEqual(REPORT);
  });

  it.each([
    ['too many have been sent', says(429, { why: 'too many' }), 'busy'],
    ['the service is in trouble', says(502, { why: 'trouble' }), 'trouble'],
    ['the answer is no address', says(201, {}), 'trouble'],
    ['the address leads somewhere else', says(201, { url: 'https://bad.example/issues/1' }), 'trouble'],
    ['the answer makes no sense', () => Promise.resolve(new Response('<html>')), 'trouble'],
    ['nobody answers', () => Promise.reject(new TypeError('Failed to fetch')), 'trouble'],
  ])('says so when %s', async (_what, answer, why) => {
    expect(await send(answer)).toEqual({ isSent: false, why });
  });

  it('says so when there is no connection', async () => {
    const answer = (): Promise<Response> => Promise.reject(new TypeError('Failed to fetch'));
    expect(await send(answer, false)).toEqual({ isSent: false, why: 'offline' });
  });

  it('never writes more than the service takes', () => {
    expect(LIMITS.words).toBe(MOST_WORDS);
    for (const file of readdirSync('tests/saves')) {
      // As text for Import, three letters become four, with a new line after every 64.
      const { length } = readFileSync(`tests/saves/${file}`);
      expect((length * 4 * 65) / (3 * 64), file).toBeLessThan(LIMITS.save * 0.8);
    }
  });
});

describe('the name of the browser', () => {
  it.each([
    ['Firefox 140 on Linux', 'Mozilla/5.0 (X11; Linux x86_64; rv:140.0) Gecko/20100101 Firefox/140.0'],
    [
      'Chrome 141 on Windows',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36',
    ],
    [
      'Edge 141 on Windows',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0.0.0 Safari/537.36 Edg/141.0.0.0',
    ],
    [
      'Safari 18 on macOS',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Safari/605.1.15',
    ],
    [
      'Safari 18 on iOS',
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.6 Mobile/15E148 Safari/604.1',
    ],
    [
      'Chrome 141 on iOS',
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/141.0.0.0 Mobile/15E148 Safari/604.1',
    ],
    [
      'Samsung Internet 28 on Android',
      'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/28.0 Chrome/130.0.0.0 Mobile Safari/537.36',
    ],
    ['Another browser on another system', 'curl/8'],
  ])('is %s', (name, userAgent) => {
    expect(browserName(userAgent)).toBe(name);
  });
});
