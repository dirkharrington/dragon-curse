/** How many letters each answer of the player may have. The service takes no more. */
export const MOST_WORDS = 1500;

/** What a player tells about a problem, and what the game adds to it. */
export interface Report {
  readonly happened: string;
  /** What should have happened instead. May be empty. */
  readonly expected: string;
  /** What the game knows about the visit, one thing in each line. */
  readonly facts: readonly string[];
  /** A saved game as text, if the player agrees. */
  readonly save: string | null;
}

/** What became of a report: where it can be read, or why it was not sent. */
export type Sent =
  | { readonly isSent: true; readonly address: string }
  | {
      readonly isSent: false;
      /** There is no connection, others have sent too much, or something is wrong with the service. */
      readonly why: 'offline' | 'busy' | 'trouble';
    };

/** The part of the browser that sends. */
export interface Post {
  readonly fetch: typeof fetch;
  /** Whether the device has a connection, as far as it knows. */
  readonly isOnline: () => boolean;
}

/** How long the service may take. It asks GitHub several times. */
const PATIENCE = 30_000;
const TOO_MANY = 429;

/**
 * Sends a report to the service that makes an issue of it. Never throws.
 *
 * @param service The address of the service.
 * @param issues How the address of every issue begins.
 */
export async function sendReport(post: Post, service: string, issues: string, report: Report): Promise<Sent> {
  try {
    const answer = await post.fetch(service, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(report),
      // The service has to know which site this is, and nothing else.
      credentials: 'omit',
      signal: AbortSignal.timeout(PATIENCE),
    });
    if (!answer.ok) {
      return { isSent: false, why: answer.status === TOO_MANY ? 'busy' : 'trouble' };
    }
    const { url } = (await answer.json()) as { readonly url?: unknown };
    // This becomes a link, so it may only lead to where reports are.
    return typeof url === 'string' && url.startsWith(issues)
      ? { isSent: true, address: url }
      : { isSent: false, why: 'trouble' };
  } catch {
    return { isSent: false, why: post.isOnline() ? 'trouble' : 'offline' };
  }
}

/** How browsers call themselves. The first one that fits is right, because most also claim to be others. */
const BROWSERS: readonly (readonly [name: string, sign: RegExp])[] = [
  ['Edge', /Edg(?:e|A|iOS)?\/(\d+)/],
  ['Opera', /(?:OPR|OPT)\/(\d+)/],
  ['Samsung Internet', /SamsungBrowser\/(\d+)/],
  ['Firefox', /(?:Firefox|FxiOS)\/(\d+)/],
  ['Chrome', /(?:Chrome|CriOS)\/(\d+)/],
  ['Safari', /Version\/(\d+).*Safari\//],
];

const SYSTEMS: readonly (readonly [name: string, sign: RegExp])[] = [
  ['iOS', /iPhone|iPad|iPod/],
  ['Android', /Android/],
  ['ChromeOS', /CrOS/],
  ['Windows', /Windows/],
  ['macOS', /Macintosh/],
  ['Linux', /Linux/],
];

/** Which browser it is, with its version and system, such as "Firefox 140 on Linux". */
export function browserName(userAgent: string): string {
  const browser = BROWSERS.flatMap(([name, sign]) => {
    const version = sign.exec(userAgent)?.[1];
    return version === undefined ? [] : [`${name} ${version}`];
  })[0];
  const system = SYSTEMS.find(([, sign]) => sign.test(userAgent))?.[0];
  return `${browser ?? 'Another browser'} on ${system ?? 'another system'}`;
}
