/**
 * Turns reports from the game into issues on GitHub. It runs on Cloudflare and is
 * the only place that knows the key. It keeps nothing: no texts, no addresses.
 * docs/bug-reports.md says how to set it up.
 */

/** Counts how often something happens, without telling anybody. */
export interface Limiter {
  limit(options: { readonly key: string }): Promise<{ readonly success: boolean }>;
}

/** What wrangler.jsonc sets, and the two secrets that are only on Cloudflare. */
export interface Env {
  /** The site that the game is on. */
  readonly GAME: string;
  /** Where the issues go, such as "owner/name". */
  readonly REPOSITORY: string;
  /** Where GitHub answers programs. */
  readonly GITHUB: string;
  /** The number or the client ID of the GitHub App. */
  readonly GITHUB_APP_ID?: string;
  /** Its private key: the whole file that GitHub gave out. */
  readonly GITHUB_APP_KEY?: string;
  /** How much one sender may do in a minute, and all of them together. */
  readonly SENDER: Limiter;
  readonly EVERYBODY: Limiter;
}

/** What the game may send at most, in letters. */
export const LIMITS = { words: 1500, facts: 12, fact: 300, save: 45_000, whole: 60_000 } as const;

/** How many reports there may be in 24 hours. */
export const MOST_A_DAY = 50;

/** What every issue from the game is marked with. */
export const LABEL = 'from the game';

const DAY = 86_400_000;
/** How long GitHub may take to answer. */
const PATIENCE = 10_000;
const TITLE = 70;
/** Text in a block does not wrap by itself. */
const WIDTH = 90;

interface Report {
  readonly happened: string;
  readonly expected: string;
  readonly facts: readonly string[];
  readonly save: string | null;
}

/** Something is not set up as it should be. The words are for whoever looks after the service. */
class Trouble extends Error {}

const isText = (value: unknown, most: number): value is string =>
  typeof value === 'string' && value.length <= most;

/** The report in a text, or null when it is not one. */
const readReport = (text: string): Report | null => {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return null;
  }
  const { happened, expected, facts, save } = (value ?? {}) as Readonly<Record<string, unknown>>;
  const isFine =
    isText(happened, LIMITS.words) &&
    happened.trim() !== '' &&
    isText(expected, LIMITS.words) &&
    Array.isArray(facts) &&
    facts.length <= LIMITS.facts &&
    facts.every((fact) => isText(fact, LIMITS.fact)) &&
    (save === null || isText(save, LIMITS.save));
  return isFine ? { happened, expected, facts: facts, save } : null;
};

/** What was sent, or null when it is too long. Stops reading as soon as it is. */
const readBody = async (request: Request): Promise<string | null> => {
  const decoder = new TextDecoder();
  let text = '';
  for await (const part of request.body ?? []) {
    text += decoder.decode(part, { stream: true });
    if (text.length > LIMITS.whole) {
      return null;
    }
  }
  return text;
};

/** Leaves out what cannot be seen and could turn the text around. */
const plain = (text: string): string =>
  text.replaceAll(/\r\n?/g, '\n').replaceAll(/[^\P{C}\n]/gu, '').trim();

const wrapped = (text: string): string =>
  text
    .split('\n')
    .flatMap((line) => line.match(new RegExp(`.{1,${WIDTH}}(?= |$)|.{1,${WIDTH}}`, 'gu')) ?? [''])
    .map((line) => line.trim())
    .join('\n');

/** Text in a block that nothing in it can end. Names and links in there do nothing. */
const block = (text: string): string => {
  const inner = wrapped(plain(text));
  const longest = Math.max(2, ...Array.from(inner.matchAll(/`+/g), ([run]) => run.length));
  const fence = '`'.repeat(longest + 1);
  return `${fence}text\n${inner === '' ? '-' : inner}\n${fence}`;
};

/** The first line of what happened, without anything that means something to GitHub. */
const titleOf = (happened: string): string => {
  const [line = ''] = plain(happened).split('\n');
  const words = line.replaceAll(/[^\p{L}\p{N}\p{Zs}.,:;!?'"()%+-]/gu, '').replaceAll(/\s+/g, ' ').trim();
  if (words === '') {
    return 'A report from the game';
  }
  const letters = Array.from(words);
  return letters.length > TITLE ? `${letters.slice(0, TITLE).join('').trim()}…` : words;
};

const bodyOf = ({ happened, expected, facts, save }: Report): string =>
  [
    '### What happened',
    block(happened),
    '### What should have happened',
    block(expected),
    '### What the game adds',
    block(facts.join('\n')),
    ...(save === null
      ? []
      : [
          '<details><summary>Saved game, for Import</summary>',
          block(save),
          '</details>',
        ]),
  ].join('\n\n');

const base64 = (bytes: Uint8Array): string =>
  btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(''))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');

const utf8 = (text: string): Uint8Array<ArrayBuffer> => new TextEncoder().encode(text);

/** One piece in the language that keys are written in: what it is, how long it is, what is in it. */
const piece = (kind: number, content: Uint8Array): Uint8Array<ArrayBuffer> => {
  const { length } = content;
  const size = length < 0x80 ? [length] : [0x82, length >> 8, length & 0xff];
  return Uint8Array.from([kind, ...size, ...content]);
};

/** "Version 0, made for RSA". GitHub leaves this out of its files, and browsers and Cloudflare want it. */
const RSA = [0x02, 0x01, 0x00, 0x30, 0x0d, 0x06, 0x09, 0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01, 0x05, 0x00];

const readKey = async (file: string): Promise<CryptoKey> => {
  try {
    const [, kind, text] = /-----BEGIN (RSA )?PRIVATE KEY-----(.+)-----END/s.exec(file) as RegExpExecArray;
    // Some forms turn the ends of lines into a backslash and an n.
    const bytes = Uint8Array.from(atob((text as string).replaceAll(/\\n|\s/g, '')), (letter) =>
      letter.charCodeAt(0),
    );
    const whole =
      kind === undefined ? bytes : piece(0x30, Uint8Array.from([...RSA, ...piece(0x04, bytes)]));
    const kindOfKey = { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' };
    return await crypto.subtle.importKey('pkcs8', whole, kindOfKey, false, ['sign']);
  } catch {
    throw new Trouble('GITHUB_APP_KEY cannot be read. It has to be the whole file from GitHub, with its first and last line.');
  }
};

/** Proves to GitHub for a few minutes that this is the app. */
const signIn = async ({ GITHUB_APP_ID, GITHUB_APP_KEY }: Env): Promise<string> => {
  if (GITHUB_APP_ID === undefined || GITHUB_APP_KEY === undefined) {
    throw new Trouble('GITHUB_APP_ID and GITHUB_APP_KEY are not both set. Add them under Settings, as secrets.');
  }
  const key = await readKey(GITHUB_APP_KEY);
  const now = Math.floor(Date.now() / 1000);
  // Clocks differ a little.
  const claims = { iat: now - 60, exp: now + 300, iss: GITHUB_APP_ID.trim() };
  const text = [{ alg: 'RS256', typ: 'JWT' }, claims].map((part) => base64(utf8(JSON.stringify(part)))).join('.');
  const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, utf8(text));
  return `${text}.${base64(new Uint8Array(signature))}`;
};

/** What to look at when GitHub refuses. */
const REFUSALS: Readonly<Record<number, string>> = {
  401: 'GitHub does not accept the key. Do GITHUB_APP_ID and GITHUB_APP_KEY belong to the same app?',
  403: 'GitHub refuses. The app needs the permission "Issues: Read and write".',
  404: 'GitHub cannot find the app in the repository. Is it installed there?',
};

const askGitHub = async (env: Env, token: string, path: string, body?: object): Promise<unknown> => {
  const answer = await fetch(`${env.GITHUB}/${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'User-Agent': 'dragon-curse-reports',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(PATIENCE),
  });
  if (!answer.ok) {
    throw new Trouble(REFUSALS[answer.status] ?? `GitHub answered ${answer.status}.`);
  }
  return answer.json();
};

/** A key for one hour that opens nothing but the issues of this one repository. */
const openIssues = async (env: Env): Promise<string> => {
  const app = await signIn(env);
  const { id } = (await askGitHub(env, app, `repos/${env.REPOSITORY}/installation`)) as { readonly id: number };
  const { token } = (await askGitHub(env, app, `app/installations/${id}/access_tokens`, {
    repositories: [env.REPOSITORY.split('/')[1]],
    permissions: { issues: 'write' },
  })) as { readonly token: string };
  return token;
};

/** Whether there have been as many reports in the last 24 hours as there may be. GitHub does the counting. */
const isFull = async (env: Env, token: string): Promise<boolean> => {
  const query = new URLSearchParams({
    labels: LABEL,
    state: 'all',
    sort: 'created',
    direction: 'desc',
    per_page: String(MOST_A_DAY),
  });
  const newest = (await askGitHub(env, token, `repos/${env.REPOSITORY}/issues?${query.toString()}`)) as
    readonly { readonly created_at: string }[];
  const last = newest[MOST_A_DAY - 1];
  return last !== undefined && Date.parse(last.created_at) > Date.now() - DAY;
};

const mayGoOn = async (request: Request, { SENDER, EVERYBODY }: Env): Promise<boolean> => {
  const sender = await SENDER.limit({ key: request.headers.get('CF-Connecting-IP') ?? 'unknown' });
  return sender.success && (await EVERYBODY.limit({ key: 'everybody' })).success;
};

/** Takes a report. The answer has the address of the issue, or a number that says what was wrong. */
const take = async (request: Request, env: Env): Promise<Response> => {
  if (!(await mayGoOn(request, env))) {
    return Response.json({ why: 'too many' }, { status: 429 });
  }
  const text = await readBody(request);
  if (text === null) {
    return Response.json({ why: 'too long' }, { status: 413 });
  }
  const report = readReport(text);
  if (report === null) {
    return Response.json({ why: 'not a report' }, { status: 400 });
  }
  const token = await openIssues(env);
  if (await isFull(env, token)) {
    return Response.json({ why: 'too many' }, { status: 429 });
  }
  const issue = (await askGitHub(env, token, `repos/${env.REPOSITORY}/issues`, {
    title: titleOf(report.happened),
    body: bodyOf(report),
    labels: [LABEL],
  })) as { readonly html_url: string };
  return Response.json({ url: issue.html_url }, { status: 201 });
};

/** Tells whoever sets this up whether everything is in place, without making an issue. */
const look = async (request: Request, env: Env): Promise<Response> => {
  if (!(await mayGoOn(request, env))) {
    return new Response('Too many visits. Wait a minute.', { status: 429 });
  }
  const isBusy = await isFull(env, await openIssues(env));
  const rest = isBusy ? ` There have been ${MOST_A_DAY} today, so no more are taken until tomorrow.` : '';
  return new Response(`Ready. Reports become issues in ${env.REPOSITORY}.${rest}`);
};

/** Says what went wrong: in words to a person, and only that it did to the game. */
const explain = (request: Request, error: unknown): Response => {
  const words = error instanceof Trouble ? error.message : 'GitHub did not answer.';
  console.error(words);
  return request.method === 'GET'
    ? new Response(`Not ready. ${words}`, { status: 502 })
    : Response.json({ why: 'trouble' }, { status: 502 });
};

const answer = async (request: Request, env: Env): Promise<Response> => {
  if (request.method === 'GET') {
    return look(request, env);
  }
  // Every page can ask, but browsers say honestly which one it is.
  if (request.headers.get('Origin') !== env.GAME) {
    return Response.json({ why: 'not the game' }, { status: 403 });
  }
  switch (request.method) {
    case 'OPTIONS':
      return new Response(null, { status: 204 });
    case 'POST':
      return take(request, env);
    default:
      return Response.json({ why: 'not a report' }, { status: 405 });
  }
};

export default {
  /** Answers one request. */
  async fetch(request: Request, env: Env): Promise<Response> {
    const response = await answer(request, env).catch((error: unknown) => explain(request, error));
    // Browsers only show the answer to pages of the game.
    response.headers.set('Access-Control-Allow-Origin', env.GAME);
    response.headers.set('Access-Control-Allow-Headers', 'Content-Type');
    response.headers.set('Access-Control-Max-Age', '86400');
    response.headers.set('Vary', 'Origin');
    return response;
  },
};
