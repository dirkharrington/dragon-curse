/** One file of the finished game. */
export interface BuiltFile {
  /** Where it is, seen from the page. The page itself is an empty text. */
  readonly path: string;
  /** What must be in it, as the browser wants it: `sha256-` and the sum in base64. */
  readonly integrity: string;
}

/** All files of one finished game. */
export interface Build {
  /** Differs as soon as a single file does. */
  readonly version: string;
  readonly files: readonly BuiltFile[];
}

/** The part of the browser's own cupboards for files that is needed here. */
export type Caches = Pick<CacheStorage, 'open' | 'keys' | 'delete'>;

/** The part of a service worker's surroundings that is needed here. */
export interface WorkerScope {
  readonly caches: Caches;
  readonly fetch: (request: Request) => Promise<Response>;
  /** The address of the game, with a slash at the end. */
  readonly home: string;
  skipWaiting(): Promise<void>;
  addEventListener(name: string, listener: (event: WorkerEvent) => void): void;
}

/** What a service worker is told. Which parts it has depends on its name. */
export interface WorkerEvent {
  readonly data?: unknown;
  readonly request?: Request;
  waitUntil(work: Promise<unknown>): void;
  respondWith(answer: Promise<Response>): void;
}

/** What the page says once a new version may answer it. */
export const TAKE_OVER = 'take-over';

/** Other games of the same site keep files as well. These are ours. */
const SHELF = 'dragon-curse/';
const PAGE = 'index.html';

/**
 * Keeps one whole version of the game on the device, and answers the page from
 * there. A version is kept completely or not at all, so a page never gets the
 * files of two versions, even when it asks while a new one is being put online.
 */
export class OfflineKeeper {
  readonly #scope: WorkerScope;
  readonly #files: readonly BuiltFile[];
  readonly #paths: ReadonlySet<string>;
  readonly #shelf: string;

  constructor(scope: WorkerScope, build: Build) {
    this.#scope = scope;
    this.#files = build.files;
    this.#paths = new Set(build.files.map(({ path }) => path));
    this.#shelf = SHELF + build.version;
  }

  /** Starts to listen to the browser. */
  start(): void {
    this.#scope.addEventListener('install', (event) => {
      event.waitUntil(this.keep());
    });
    this.#scope.addEventListener('activate', (event) => {
      event.waitUntil(this.tidy());
    });
    this.#scope.addEventListener('message', (event) => {
      if (event.data === TAKE_OVER) {
        event.waitUntil(this.#scope.skipWaiting());
      }
    });
    this.#scope.addEventListener('fetch', (event) => {
      const address = this.find(event.request as Request);
      if (address !== null) {
        event.respondWith(this.answer(event.request as Request, address));
      }
    });
  }

  /** Downloads every file. Fails when one is missing or belongs to another version. */
  async keep(): Promise<void> {
    const cache = await this.#scope.caches.open(this.#shelf);
    await cache.addAll(
      this.#files.map(
        ({ path, integrity }) =>
          new Request(this.#scope.home + path, { cache: 'no-cache', integrity }),
      ),
    );
  }

  /** Throws older versions away. */
  async tidy(): Promise<void> {
    const shelves = await this.#scope.caches.keys();
    await Promise.all(
      shelves
        .filter((shelf) => shelf.startsWith(SHELF) && shelf !== this.#shelf)
        .map((shelf) => this.#scope.caches.delete(shelf)),
    );
  }

  /** The address under which the wanted file is kept, or null when it is not one of the game's. */
  find(request: Pick<Request, 'method' | 'url'>): string | null {
    const { origin, pathname } = new URL(request.url);
    const address = origin + pathname;
    if (request.method !== 'GET' || !address.startsWith(this.#scope.home)) {
      return null;
    }
    const path = address.slice(this.#scope.home.length);
    const wanted = path === PAGE ? '' : path;
    return this.#paths.has(wanted) ? this.#scope.home + wanted : null;
  }

  /** The kept file. Asks the site only if the browser has thrown it away. */
  async answer(request: Request, address: string): Promise<Response> {
    const cache = await this.#scope.caches.open(this.#shelf);
    return (await cache.match(address, { ignoreVary: true })) ?? this.#scope.fetch(request);
  }
}

/** The part of `navigator.serviceWorker` that the page needs. */
export type Workers = Pick<ServiceWorkerContainer, 'register'>;

/**
 * Asks the browser to keep the game, so that it opens without a connection.
 * Call it once everything is loaded: from then on nothing of the running game
 * can change, so a new version may take over and shows when the page is next
 * opened. Browsers may refuse, for example in private windows. The game then
 * simply needs a connection. Tells whether it worked.
 */
export async function playOffline(workers: () => Workers, script: string): Promise<boolean> {
  try {
    const registration = await workers().register(script);
    const letIn = (worker: ServiceWorker | null): void => {
      const ask = (): void => {
        if (worker?.state === 'installed') {
          worker.postMessage(TAKE_OVER);
        }
      };
      worker?.addEventListener('statechange', ask);
      ask();
    };
    letIn(registration.waiting);
    letIn(registration.installing);
    registration.addEventListener('updatefound', () => {
      letIn(registration.installing);
    });
    return true;
  } catch {
    return false;
  }
}
