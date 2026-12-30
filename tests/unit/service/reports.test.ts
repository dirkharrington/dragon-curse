import { createVerify, generateKeyPairSync } from 'node:crypto';

import * as fc from 'fast-check';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import * as entry from '../../../service/index';
import service, { LABEL, LIMITS, MOST_A_DAY, type Env } from '../../../service/reports';

const GAME = 'https://player.example';
const REPOSITORY = 'somebody/some-game';
const GITHUB = 'https://github.example';
const NOW = Date.UTC(2027, 0, 5, 12);
const HOUR = 3_600_000;

const keys = generateKeyPairSync('rsa', { modulusLength: 2048 });
const KEY = keys.privateKey.export({ type: 'pkcs1', format: 'pem' }).toString();
const NEW_KEY = keys.privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();

const always = { limit: () => Promise.resolve({ success: true }) };
const never = { limit: () => Promise.resolve({ success: false }) };

const env = (changes: Partial<Env> = {}): Env => ({
  GAME,
  REPOSITORY,
  GITHUB,
  GITHUB_APP_ID: '42',
  GITHUB_APP_KEY: KEY,
  SENDER: always,
  EVERYBODY: always,
  ...changes,
});

const withoutSecrets = (): Env => {
  const { GITHUB_APP_ID: _id, GITHUB_APP_KEY: _key, ...rest } = env();
  return rest;
};

const REPORT = {
  happened: 'The goose followed me into the well.\nIt would not leave.',
  expected: 'It stays outside.',
  facts: ['Version: 1.4.0', 'Place: Hearthmere'],
  save: null as string | null,
};

/** A GitHub that only knows one app in one repository. */
class PretendGitHub {
  readonly issues: { title: string; body: string; labels: string[] }[] = [];
  readonly asked: string[] = [];
  /** When the reports before this one came in, the newest first. */
  earlier: number[] = [];
  /** How it answers to an address that ends like this, instead of as it should. */
  readonly refusals = new Map<string, number>();

  readonly answer = (address: string, init: RequestInit): Promise<Response> => {
    const { pathname, searchParams } = new URL(address);
    const key = new Headers(init.headers).get('Authorization')?.replace('Bearer ', '') ?? '';
    this.asked.push(`${init.method ?? ''} ${pathname}`);
    for (const [end, status] of this.refusals) {
      if (pathname.endsWith(end)) {
        return Promise.resolve(Response.json({ message: 'No' }, { status }));
      }
    }
    const body = typeof init.body === 'string' ? (JSON.parse(init.body) as Record<string, unknown>) : null;
    return Promise.resolve(Response.json(this.#find(pathname, searchParams, key, body)));
  };

  #find(path: string, query: URLSearchParams, key: string, body: Record<string, unknown> | null): unknown {
    switch (path) {
      case `/repos/${REPOSITORY}/installation`:
        this.#checkApp(key);
        return { id: 7 };
      case '/app/installations/7/access_tokens':
        this.#checkApp(key);
        expect(body).toEqual({ repositories: ['some-game'], permissions: { issues: 'write' } });
        return { token: 'for-an-hour' };
      case `/repos/${REPOSITORY}/issues`:
        expect(key).toBe('for-an-hour');
        if (body === null) {
          expect(Object.fromEntries(query)).toMatchObject({ labels: LABEL, state: 'all', sort: 'created', direction: 'desc' });
          const most = Number(query.get('per_page'));
          return this.earlier.slice(0, most).map((time) => ({ created_at: new Date(time).toISOString() }));
        }
        this.issues.push(body as unknown as PretendGitHub['issues'][number]);
        return { html_url: `https://github.com/${REPOSITORY}/issues/${this.issues.length}` };
      default:
        throw new Error(`Nobody asks for ${path}`);
    }
  }

  #checkApp(token: string): void {
    const [head, claims, signature] = token.split('.') as [string, string, string];
    const read = (part: string): unknown => JSON.parse(Buffer.from(part, 'base64url').toString());
    expect(read(head)).toEqual({ alg: 'RS256', typ: 'JWT' });
    expect(read(claims)).toEqual({ iat: NOW / 1000 - 60, exp: NOW / 1000 + 300, iss: '42' });
    const check = createVerify('RSA-SHA256').update(`${head}.${claims}`);
    expect(check.verify(keys.publicKey, signature, 'base64url')).toBe(true);
  }
}

let github: PretendGitHub;
const errors = vi.fn<(words: string) => void>();

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ['Date'] });
  github = new PretendGitHub();
  vi.stubGlobal('fetch', github.answer);
  vi.spyOn(console, 'error').mockImplementation(errors);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  errors.mockClear();
});

const send = (body: unknown, { origin = GAME, method = 'POST', as = env() } = {}): Promise<Response> =>
  service.fetch(
    new Request('https://reports.example/', {
      method,
      headers: { Origin: origin, 'Content-Type': 'application/json', 'CF-Connecting-IP': '192.0.2.7' },
      ...(method === 'POST' ? { body: typeof body === 'string' ? body : JSON.stringify(body) } : {}),
    }),
    as,
  );

const visit = (as = env()): Promise<Response> => service.fetch(new Request('https://reports.example/'), as);

/** What stands in the blocks of an issue, and what stands around them. */
const partsOf = (body: string): { blocks: string[]; around: string } => {
  const blocks: string[] = [];
  const around = body.replaceAll(/^(`{3,})text\n(.*?)\n\1$/gms, (_all, _fence, text: string) => {
    blocks.push(text);
    return '#';
  });
  return { blocks, around };
};

describe('the file that Cloudflare starts', () => {
  it('hands out the service and nothing else, or Cloudflare refuses it', () => {
    expect({ ...entry }).toEqual({ default: service });
  });
});

describe('a report from the game', () => {
  it('becomes an issue, and the answer says where it is', async () => {
    const answer = await send(REPORT);
    expect(answer.status).toBe(201);
    expect(await answer.json()).toEqual({ url: `https://github.com/${REPOSITORY}/issues/1` });
    expect(github.issues).toEqual([
      {
        title: 'The goose followed me into the well.',
        labels: ['from the game'],
        body: [
          '### What happened',
          '```text\nThe goose followed me into the well.\nIt would not leave.\n```',
          '### What should have happened',
          '```text\nIt stays outside.\n```',
          '### What the game adds',
          '```text\nVersion: 1.4.0\nPlace: Hearthmere\n```',
        ].join('\n\n'),
      },
    ]);
  });

  it('can bring a saved game, folded away', async () => {
    await send({ ...REPORT, expected: ' ', save: 'eyJnYW1l\nIjoiZHJh' });
    const body = github.issues[0]?.body as string;
    expect(body).toMatch(
      /<details><summary>Saved game, for Import<\/summary>\n\n```text\neyJnYW1l\nIjoiZHJh\n```\n\n<\/details>$/,
    );
    // Nothing is said about what should have happened.
    expect(partsOf(body).blocks[1]).toBe('-');
  });

  it('works with both kinds of key files, and with one that lost the ends of its lines', async () => {
    for (const key of [NEW_KEY, KEY.replaceAll('\n', '\\n'), KEY.replaceAll('\n', '\r\n')]) {
      const answer = await send(REPORT, { as: env({ GITHUB_APP_KEY: key, GITHUB_APP_ID: ' 42\n' }) });
      expect(answer.status).toBe(201);
    }
  });

  it('calls nobody and links to nothing', async () => {
    const happened = '@somebody look: https://bad.example #12 <img src=x> [here](https://bad.example)\n```\n@all\n````text\nx';
    await send({ ...REPORT, happened, facts: ['```', '@me'] });
    const { title, body } = github.issues[0] as PretendGitHub['issues'][number];
    expect(title).toBe('somebody look: https:bad.example 12 img srcx here(https:bad.example)');
    expect(partsOf(body).blocks).toEqual([happened, 'It stays outside.', '```\n@me']);
    expect(partsOf(body).around).not.toMatch(/@|bad/);
  });

  it('never gets out of its block, whatever it says', async () => {
    const wild = fc.string({ unit: fc.constantFrom('`', '~', '\n', '\r', ' ', 'a', '@', '<', '\u202e', '\0', '🐉'), maxLength: 300 });
    await fc.assert(
      fc.property(wild, wild, wild, async (happened, expected, fact) => {
        fc.pre(happened.trim() !== '');
        github.issues.length = 0;
        expect((await send({ happened, expected, facts: [fact], save: null })).status).toBe(201);
        const { title, body } = github.issues[0] as PretendGitHub['issues'][number];
        const { blocks, around } = partsOf(body);
        expect(blocks).toHaveLength(3);
        expect(around).toBe('### What happened\n\n#\n\n### What should have happened\n\n#\n\n### What the game adds\n\n#');
        expect(body).not.toMatch(/[\u202e\0\r]/);
        expect(title).toMatch(/^[^`@<>\n]+$/);
      }),
      { numRuns: 200 },
    );
  });

  it('has long lines broken, so that nobody has to scroll sideways', async () => {
    const words = Array.from({ length: 60 }, (_, index) => `word${index}`).join(' ');
    await send({ ...REPORT, happened: `${words}\n\n${'x'.repeat(200)}` });
    const { title, body } = github.issues[0] as PretendGitHub['issues'][number];
    const [happened = ''] = partsOf(body).blocks;
    const lines = happened.split('\n');
    expect(Math.max(...lines.map((line) => line.length))).toBe(90);
    expect(lines.slice(0, lines.indexOf('')).join(' ')).toBe(words);
    expect(title).toMatch(/^word0 word1 .{40,58}…$/);
  });

  it('has a title even if its first line has no words', async () => {
    await send({ ...REPORT, happened: '***\nIt is dark.' });
    expect(github.issues[0]?.title).toBe('A report from the game');
  });

  it('may be as long as the game lets it be, and GitHub still takes it', async () => {
    const answer = await send({
      happened: '`'.repeat(LIMITS.words),
      expected: 'ä'.repeat(LIMITS.words),
      facts: Array.from({ length: LIMITS.facts }, () => 'f'.repeat(LIMITS.fact)),
      save: 's'.repeat(LIMITS.save),
    });
    expect(answer.status).toBe(201);
    expect(github.issues[0]?.body.length).toBeLessThan(65_536);
  });
});

describe('what the service turns away', () => {
  it.each([
    ['nothing', ''],
    ['no JSON', '{'],
    ['null', 'null'],
    ['a report about nothing', { ...REPORT, happened: ' \n' }],
    ['words that are too long', { ...REPORT, happened: 'x'.repeat(LIMITS.words + 1) }],
    ['words that are none', { ...REPORT, expected: 5 }],
    ['facts that are none', { ...REPORT, facts: 'none' }],
    ['too many facts', { ...REPORT, facts: Array.from({ length: LIMITS.facts + 1 }, () => '') }],
    ['a fact that is too long', { ...REPORT, facts: ['x'.repeat(LIMITS.fact + 1)] }],
    ['a saved game that is too long', { ...REPORT, save: 'x'.repeat(LIMITS.save + 1) }],
  ])('%s', async (_what, body) => {
    expect((await send(body)).status).toBe(400);
    expect(github.asked).toEqual([]);
  });

  it('a letter with nothing in it', async () => {
    const request = new Request('https://reports.example/', { method: 'POST', headers: { Origin: GAME } });
    expect((await service.fetch(request, env())).status).toBe(400);
  });

  it('far too much, without reading to the end', async () => {
    let parts = 0;
    const endless = new ReadableStream<Uint8Array>({
      pull(controller) {
        parts += 1;
        controller.enqueue(new Uint8Array(10_000).fill(120));
      },
    });
    const request = new Request('https://reports.example/', {
      method: 'POST',
      headers: { Origin: GAME },
      body: endless,
      duplex: 'half',
    } as RequestInit);
    expect((await service.fetch(request, env())).status).toBe(413);
    expect(parts).toBeLessThan(12);
  });

  it('other sites, and everything that is no report', async () => {
    expect((await send(REPORT, { origin: 'https://elsewhere.example' })).status).toBe(403);
    expect((await send(REPORT, { method: 'DELETE' })).status).toBe(405);
    expect(github.asked).toEqual([]);
  });

  it('too many from one sender, and too many from everybody', async () => {
    const sender = { limit: vi.fn(always.limit) };
    const everybody = { limit: vi.fn(always.limit) };
    await send(REPORT, { as: env({ SENDER: sender, EVERYBODY: everybody }) });
    expect(sender.limit).toHaveBeenCalledWith({ key: '192.0.2.7' });
    expect(everybody.limit).toHaveBeenCalledWith({ key: 'everybody' });
    const before = github.asked.length;
    everybody.limit.mockClear();
    // Somebody who sends too much does not use up what is there for the others.
    expect((await send(REPORT, { as: env({ SENDER: never, EVERYBODY: everybody }) })).status).toBe(429);
    expect(everybody.limit).not.toHaveBeenCalled();
    expect((await send(REPORT, { as: env({ EVERYBODY: never }) })).status).toBe(429);
    expect(github.asked).toHaveLength(before);
  });

  it('more than there may be in a day', async () => {
    const times = (oldest: number): number[] =>
      Array.from({ length: MOST_A_DAY + 5 }, (_, index) => NOW - (oldest * index) / (MOST_A_DAY - 1));
    github.earlier = times(23 * HOUR);
    const answer = await send(REPORT);
    expect(answer.status).toBe(429);
    expect(await answer.json()).toEqual({ why: 'too many' });
    expect(github.issues).toEqual([]);
    github.earlier = times(25 * HOUR);
    expect((await send(REPORT)).status).toBe(201);
    github.earlier = times(HOUR).slice(0, MOST_A_DAY - 1);
    expect((await send(REPORT)).status).toBe(201);
  });
});

describe('when something is not in place', () => {
  it.each([
    ['the secrets are missing', withoutSecrets(), /^Not ready\. GITHUB_APP_ID and GITHUB_APP_KEY are not both set/],
    ['the key is no key', env({ GITHUB_APP_KEY: 'secret' }), /GITHUB_APP_KEY cannot be read/],
    [
      'the key is damaged',
      env({ GITHUB_APP_KEY: '-----BEGIN RSA PRIVATE KEY-----\nAAAA\n-----END RSA PRIVATE KEY-----' }),
      /GITHUB_APP_KEY cannot be read/,
    ],
  ])('says so when %s', async (_what, as, words) => {
    const page = await visit(as);
    expect(page.status).toBe(502);
    expect(await page.text()).toMatch(words);
    // The game only learns that it did not work, and never why.
    const answer = await send(REPORT, { as });
    expect(answer.status).toBe(502);
    expect(await answer.json()).toEqual({ why: 'trouble' });
    expect(github.asked).toEqual([]);
  });

  it.each([
    [401, '/installation', /belong to the same app/],
    [404, '/installation', /Is it installed there/],
    [403, '/issues', /Issues: Read and write/],
    [500, '/issues', /GitHub answered 500/],
  ])('says so when GitHub answers %i to %s', async (status, end, words) => {
    github.refusals.set(end, status);
    expect(await (await visit()).text()).toMatch(words);
    expect((await send(REPORT)).status).toBe(502);
    expect(github.issues).toEqual([]);
  });

  it('says so when GitHub does not answer', async () => {
    vi.stubGlobal('fetch', () => Promise.reject(new TypeError('No connection')));
    expect(await (await visit()).text()).toBe('Not ready. GitHub did not answer.');
  });

  it('writes down what went wrong, and nothing of what the player wrote', async () => {
    github.refusals.set('/issues', 500);
    await send(REPORT);
    expect(errors.mock.calls).toEqual([['GitHub answered 500.']]);
  });
});

describe('a visit to the address of the service', () => {
  it('says that everything is in place, and makes no issue', async () => {
    const page = await visit();
    expect(page.status).toBe(200);
    expect(await page.text()).toBe(`Ready. Reports become issues in ${REPOSITORY}.`);
    expect(github.asked.filter((what) => what.startsWith('POST'))).toEqual([
      'POST /app/installations/7/access_tokens',
    ]);
  });

  it('says when the day is full, and counts as well', async () => {
    github.earlier = Array.from({ length: MOST_A_DAY }, () => NOW);
    expect(await (await visit()).text()).toContain('no more are taken until tomorrow');
    expect((await visit(env({ SENDER: never }))).status).toBe(429);
  });
});

describe('what browsers want to know before they send', () => {
  it('is that the game may, and only the game', async () => {
    const answer = await send(null, { method: 'OPTIONS' });
    expect(answer.status).toBe(204);
    for (const each of [answer, await send(REPORT), await send('{')]) {
      expect(each.headers.get('Access-Control-Allow-Origin')).toBe(GAME);
      expect(each.headers.get('Access-Control-Allow-Headers')).toBe('Content-Type');
      expect(each.headers.get('Vary')).toBe('Origin');
    }
    expect((await send(null, { method: 'OPTIONS', origin: 'https://elsewhere.example' })).status).toBe(403);
  });
});
