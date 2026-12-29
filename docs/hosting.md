# Hosting

The finished game is a folder of files. It needs no server of its own, so any place that serves files can host it, in the root of a site or in any folder below.

## GitHub Pages

Every push to `main` that passes the rules and the browser tests goes online at `https://<owner>.github.io/<repository>/`. For this repository that is <https://dirkharrington.github.io/dragon-curse/>.

The job `publish` in `.github/workflows/check.yml` does it. The game is built once, in the job `build`. All journeys play those very files, in Firefox and in the engine of Safari as well, and those are the ones that go online. It does not wait for the tests with deliberate faults, which take longer and are about the tests, not the game.

The job `visit` then opens the game at its real address, checks that it is the version just tested, cuts the connection and plays on. If it fails, look at the site before anything else.

**To switch it on**, for example in a copy of the repository: open **Settings**, then **Pages**, and choose **GitHub Actions** as the source. Do not choose a branch: the repository holds the source code, which browsers cannot run.

**To take the game offline**, choose **Unpublish site** in the same place, and remove the job `publish`, or the next push puts it online again.

## Anywhere else

```bash
npm run build
```

Then copy everything in `dist` to the host.

- The address must begin with `https://`. Browsers keep nothing for offline play on plain `http://`, except on `localhost`.
- The host must not change the files, for example by shrinking them. The game would still run, but not offline, because the files would no longer match their sums.

To try the finished game on your own computer:

```bash
npm run preview
```

## Playing offline

After the first visit the game opens without a connection. The build adds one more file, `offline.js`, a [service worker](https://developer.mozilla.org/docs/Web/API/Service_Worker_API): a small program that the browser keeps and asks before it asks the network.

| Moment | What happens |
|---|---|
| First visit | The game loads as usual. Then the worker downloads all files, about 1.4 MB, and keeps them |
| Every later visit | Everything comes from the device, with or without a connection |
| A new version is online | The visit starts with the version on the device, and the new one is downloaded meanwhile. **It shows at the next visit or reload** |
| A download fails, or files of two versions are mixed | Nothing is kept of it. The old version goes on working, and the next visit tries again |

Saves are not touched by any of this. They are in another part of the browser.

The worker knows the sum of every file (`sha256`), which the build writes into it. So one changed file makes a new version, and a file of the wrong version is refused. [Why it works this way](decisions/README.md#a-version-is-kept-whole-or-not-at-all).

| Part | Where |
|---|---|
| Rules of the worker, and the page's request for it | `src/platform/offline.ts`, tested without a browser |
| The worker itself | `src/worker.ts` |
| The list of files, and building the worker | `tools/vite/offlinePlugin.ts` |
| Name, colours and icons on a home screen | `public/manifest.webmanifest`, `tools/art/icon.ts` |
| Tests that switch the site off, change it and break it | `tests/e2e/offline.spec.ts` |
| The visit to the real site | `tests/e2e/live.spec.ts`, which only runs when `LIVE_SITE` holds an address |

The worker is not used by `npm run dev`, and not when the game is shown inside another page.

## If something is wrong

| What you see | Why | What to do |
|---|---|---|
| An old version right after a push | The device shows what it has and fetches the new one meanwhile | Reload once more after a few seconds. GitHub needs a minute or two as well |
| The job `publish` fails | Pages is not switched on, or its source is a branch | Choose GitHub Actions as described above, then run the job again |
| The game opens online, but not offline | A private window, plain `http://`, or a host that changes files | See [Anywhere else](#anywhere-else) |
