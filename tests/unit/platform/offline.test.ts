import { describe, expect, it, vi } from 'vitest';

import {
  OfflineKeeper,
  playOffline,
  TAKE_OVER,
  type Build,
  type WorkerEvent,
  type WorkerScope,
  type Workers,
} from '../../../src/platform/offline';

const HOME = 'https://games.test/dragon-curse/';
const BUILD: Build = {
  version: 'two',
  files: [
    { path: '', integrity: 'sha256-page' },
    { path: 'assets/tiles.png', integrity: 'sha256-tiles' },
  ],
};

/** A browser's cupboards for files, and a site that answers with the address it was asked for. */
class Device {
  readonly shelves = new Map<string, Map<string, string>>();
  readonly asked: Request[] = [];
  readonly listeners = new Map<string, (event: WorkerEvent) => void>();
  readonly skipWaiting = vi.fn(() => Promise.resolve());
  isBroken = false;

  readonly scope: WorkerScope = {
    home: HOME,
    skipWaiting: this.skipWaiting,
    fetch: (request) => Promise.resolve(new Response(`site ${request.url}`)),
    addEventListener: (name, listener) => {
      this.listeners.set(name, listener);
    },
    caches: {
      keys: () => Promise.resolve([...this.shelves.keys()]),
      delete: (name) => Promise.resolve(this.shelves.delete(name)),
      open: (name) => {
        const shelf = this.shelves.get(name) ?? new Map<string, string>();
        this.shelves.set(name, shelf);
        return Promise.resolve({
          addAll: (requests: Request[]) => {
            this.asked.push(...requests);
            if (this.isBroken) {
              return Promise.reject(new TypeError('The files do not fit together'));
            }
            for (const { url } of requests) {
              shelf.set(url, `kept ${url}`);
            }
            return Promise.resolve();
          },
          match: (address: string) => {
            const text = shelf.get(address);
            return Promise.resolve(text === undefined ? undefined : new Response(text));
          },
        } as unknown as Cache);
      },
    },
  };

  /** Tells the worker something, and waits until it is done. */
  async tell(name: string, details: Omit<WorkerEvent, 'waitUntil' | 'respondWith'> = {}): Promise<string | null> {
    const work: Promise<unknown>[] = [];
    const answers: Promise<Response>[] = [];
    this.listeners.get(name)?.({
      ...details,
      waitUntil: (promise) => {
        work.push(promise);
      },
      respondWith: (promise) => {
        answers.push(promise);
      },
    });
    await Promise.all(work);
    const [answer] = await Promise.all(answers);
    return answer === undefined ? null : answer.text();
  }

  ask(address: string, method = 'GET'): Promise<string | null> {
    return this.tell('fetch', { request: new Request(address, { method }) });
  }
}

const start = (): Device => {
  const device = new Device();
  new OfflineKeeper(device.scope, BUILD).start();
  return device;
};

describe('OfflineKeeper', () => {
  it('keeps every file, and insists on the right content', async () => {
    const device = start();
    await device.tell('install');
    expect(device.asked.map(({ url, integrity, cache }) => [url, integrity, cache])).toEqual([
      [HOME, 'sha256-page', 'no-cache'],
      [`${HOME}assets/tiles.png`, 'sha256-tiles', 'no-cache'],
    ]);
    expect([...device.shelves.keys()]).toEqual(['dragon-curse/two']);
  });

  it('is not installed when a file is missing or of another version', async () => {
    const device = start();
    device.isBroken = true;
    await expect(device.tell('install')).rejects.toThrow('The files do not fit together');
  });

  it('throws away older versions of this game only', async () => {
    const device = start();
    device.shelves.set('dragon-curse/one', new Map());
    device.shelves.set('another-game', new Map());
    await device.tell('install');
    await device.tell('activate');
    expect([...device.shelves.keys()]).toEqual(['another-game', 'dragon-curse/two']);
  });

  it('takes over when the page says so, and at no other word', async () => {
    const device = start();
    await device.tell('message', { data: 'something else' });
    expect(device.skipWaiting).not.toHaveBeenCalled();
    await device.tell('message', { data: TAKE_OVER });
    expect(device.skipWaiting).toHaveBeenCalledOnce();
  });

  it('answers with what it kept, however the page is asked for', async () => {
    const device = start();
    await device.tell('install');
    for (const address of [HOME, `${HOME}?seed=7`, `${HOME}index.html`, `${HOME}#top`]) {
      expect(await device.ask(address), address).toBe(`kept ${HOME}`);
    }
    expect(await device.ask(`${HOME}assets/tiles.png`)).toBe(`kept ${HOME}assets/tiles.png`);
  });

  it('leaves everything else to the browser', async () => {
    const device = start();
    await device.tell('install');
    for (const address of [`${HOME}missing.png`, 'https://games.test/', 'https://elsewhere.test/dragon-curse/']) {
      expect(await device.ask(address), address).toBeNull();
    }
    expect(await device.ask(HOME, 'POST')).toBeNull();
  });

  it('asks the site again for a file that the browser has thrown away', async () => {
    const device = start();
    expect(await device.ask(HOME)).toBe(`site ${HOME}`);
  });
});

/** A worker as the page sees it. */
class SeenWorker extends EventTarget {
  readonly postMessage = vi.fn();

  constructor(public state: ServiceWorkerState) {
    super();
  }

  become(state: ServiceWorkerState): void {
    this.state = state;
    this.dispatchEvent(new Event('statechange'));
  }
}

class Registration extends EventTarget {
  waiting: SeenWorker | null = null;
  installing: SeenWorker | null = null;
}

const register = (registration: Registration): { workers: () => Workers; asked: string[] } => {
  const asked: string[] = [];
  const workers = {
    register: (script: string) => {
      asked.push(script);
      return Promise.resolve(registration);
    },
  };
  return { workers: () => workers as unknown as Workers, asked };
};

describe('playOffline', () => {
  it('asks for the worker', async () => {
    const { workers, asked } = register(new Registration());
    expect(await playOffline(workers, 'offline.js')).toBe(true);
    expect(asked).toEqual(['offline.js']);
  });

  it('lets in a version that is already waiting', async () => {
    const registration = new Registration();
    registration.waiting = new SeenWorker('installed');
    await playOffline(register(registration).workers, 'offline.js');
    expect(registration.waiting.postMessage).toHaveBeenCalledExactlyOnceWith(TAKE_OVER);
  });

  it('lets in a version that is still being downloaded, once it is whole', async () => {
    const registration = new Registration();
    const worker = new SeenWorker('installing');
    registration.installing = worker;
    await playOffline(register(registration).workers, 'offline.js');
    expect(worker.postMessage).not.toHaveBeenCalled();
    worker.become('installed');
    worker.become('activating');
    expect(worker.postMessage).toHaveBeenCalledExactlyOnceWith(TAKE_OVER);
  });

  it('lets in a version that is found while the game runs, but not a broken one', async () => {
    const registration = new Registration();
    await playOffline(register(registration).workers, 'offline.js');
    const broken = new SeenWorker('installing');
    registration.installing = broken;
    registration.dispatchEvent(new Event('updatefound'));
    broken.become('redundant');
    expect(broken.postMessage).not.toHaveBeenCalled();
    const whole = new SeenWorker('installing');
    registration.installing = whole;
    registration.dispatchEvent(new Event('updatefound'));
    whole.become('installed');
    expect(whole.postMessage).toHaveBeenCalledExactlyOnceWith(TAKE_OVER);
  });

  it('says no when the browser refuses, and never throws', async () => {
    const missing = (): Workers => undefined as unknown as Workers;
    const refusing = (): Workers => {
      throw new DOMException('Not here', 'SecurityError');
    };
    const failing = (): Workers => ({ register: () => Promise.reject(new TypeError('404')) });
    for (const workers of [missing, refusing, failing]) {
      expect(await playOffline(workers, 'offline.js')).toBe(false);
    }
  });
});
