import { OfflineKeeper, type Build, type WorkerScope } from './platform/offline';

/** Filled in when the game is built, by tools/vite/offlinePlugin.ts. */
declare const __BUILD__: Build;

/** What this file is run in. TypeScript only knows the names of a page here. */
const scope = self as unknown as Omit<WorkerScope, 'home'> & {
  readonly registration: ServiceWorkerRegistration;
};

new OfflineKeeper(
  {
    caches: scope.caches,
    fetch: (request) => scope.fetch(request),
    home: scope.registration.scope,
    skipWaiting: () => scope.skipWaiting(),
    addEventListener: (name, listener) => {
      scope.addEventListener(name, listener);
    },
  },
  __BUILD__,
).start();
