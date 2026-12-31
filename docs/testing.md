# Testing

| Kind | Folder | What it proves |
|---|---|---|
| Unit | `tests/unit` | Every rule, tool and presenter does what it says |
| Property | `tests/property` | Rules hold for 1,000 rounds of random play each |
| Content | `tests/content` | The real story and maps have no broken references or dead ends, every route can be finished, every fight is fair, and old saves still open |
| Browser | `tests/browser` | Input, sound and every screen work in Chromium |
| End to end | `tests/e2e` | A robot plays the built game with the keyboard, the usual keys and others, screens look as approved, the game goes on when its site is switched off, and the page says what to do when a file is missing |

```bash
npm test
```

runs the first four and measures coverage. `npm run test:unit` runs the first three alone and takes a few seconds. For the last one:

```bash
npm run build
```

```bash
npm run test:e2e
```

## Everything at once

```bash
npm run check
```

runs all checks but the ones in the finished game. It takes about eight minutes with four processors. Whatever needs only one of them runs side by side, and a check that passes takes one line. If one fails, you see all it said, and the checks after it are left out.

GitHub does the same after every push, on many computers at once (`.github/workflows/check.yml`). The tests and the journeys are split into three parts each, and the deliberate faults into four. The job `coverage` puts the three parts of the tests together, because only all of them together reach every line. To run one part on your own computer:

```bash
npm test -- --shard=1/3
```

```bash
npm run test:e2e -- --shard=1/3
```

## Coverage

Everything needs 100% of lines, branches and functions, except scenes and UI, which need 90%. [Why](decisions/README.md#100-coverage-except-for-drawing). The report is in `coverage/index.html`.

## Deliberate faults

Coverage says that a line has run, not that a test would notice if it were wrong. So [Stryker](https://stryker-mutator.io) breaks the rules in `src/core` on purpose, one small fault at a time, and runs the tests that touch it:

```bash
npm run test:mutation
```

It fails if fewer than 85% of the faults are noticed. It takes 25 to 40 minutes, so it is not part of `npm run check`, but GitHub runs it after every push, in four parts side by side. `PART=2/4 npm run test:mutation` runs the second of them. `coverage/mutation.html` shows every fault that got away. Many of those change nothing that could be seen, such as the words of an error that should never happen.

## The robot

`tools/play` holds a player of middling skill that knows the rules but not the screens. It finds its own way across all maps, shops, fights, upgrades its gear, breaks raised shields, burns what grows back, saves its magic for the rounds in which it works, wakes the fallen, works the chains of the lighthouse, the points of the mines and the mirrors of the temple, takes plates off, answers riddles, carries words to where they are needed, minds what the last in the row does when somebody copies it, heals before a word is taken away, rests when it is hurt, buys what it needs after a defeat, gets a level stronger after two, where it trained last or, if there is no way back to that, where it is, and goes back by shrine if that is quicker. It remembers what it has worked out, such as that no lever in the world helps as long as nothing has changed, because it plays forty whole games in every check.

| Used by | For |
|---|---|
| `npm run playthrough` | Playing every route in `routes.ts` to its end, in twelve games with different luck, and in four more on Easy and on Hard. A chapter may take at most three defeats, one on Easy, and six on Hard. The games run side by side: here in processes, and in `tests/content/playthrough` in files with a few games each. The route `secrets` must set every story flag there is. At the end there is a line for every chapter: level, minutes, battles, defeats, and gold, and one for every difficulty. `gates.test.ts` looks before every boss of the story whether somebody could walk past it |
| `npm run balance` | Fighting every boss 1,000 times on every difficulty and comparing the result with the targets in `trials.ts`. Every boss has to be easier on Easy and harder on Hard. The bosses of the second edition and the row on its last page are among them. As many processes as there are processors fetch one fight after the other, which changes nothing about the numbers. `tests/content/balance` does the same, in files that run side by side. The [report](reference/balance.md) is written by `npm run docs:build`, together with what the same games on every route were like |
| `tests/e2e/player.ts` | Playing in a real browser, with keys. `chapter.spec.ts` plays the dragon scene, an upgrade, Sir Halvard, the mending of Dawnbrand and the road to chapter 2. `forest.spec.ts` plays the way to Wren, "All attack", Mother Bramble and the road to the coast. `coast.spec.ts` plays Osric joining, the lamp in the tower, the Drowned Keeper, and a journey by ship with a break in between. `dunmarrow.spec.ts` plays the evening at the gate, Tamsin joining, a cart on both of its tracks, Ironmaw, and a journey from shrine to shrine. `desert.spec.ts` plays the name of the wind, the mirrors, the Sphinx with a wrong and with right answers, and the second mending of Dawnbrand. `spire.spec.ts` plays a word that is handed over and taken back, Captain Morrow, and both endings with the day after and the credits, with the name spelled wrong first. `forge.spec.ts` plays the embers running away, a bowl that opens a door and shuts it again, the First Smith, and the name in the cellar. `book.spec.ts` loses a fight in the second edition and wins another, and looks at what stays. `awards.spec.ts` wins an award, begins a new game, loads the page again, takes a save to an empty browser, and closes the big show after a chapter |

The one in the browser runs the same rules next to the page. It checks that the game says exactly what the rules say, blow by blow. It reads the text the game gives to screen readers, so that text is tested too.

```ts
const player = await Player.begin(page);
await player.visit('brannoc');           // a person, a thing or a square, by its id
await player.walkTo('mill');             // through doors, and through any battles on the way
expect(player.state.gold).toBe(60);
```

`Player.resume(page, { … })` starts from a saved game with whatever state a test needs. All awards have been won before that, so that no show gets in the way. A journey that is about them says `'proven'`, and has only those that its state proves.

`tests/content/spire.test.ts` and `forge.test.ts` go a step further than the robot. They try every order in which words can be handed over in the Spire and taken back, and embers be laid into the bowls of the First Forge, and show that nobody can lock themselves in. The search itself is in `tests/helpers/explore.ts`, and it walks through doors, so one puzzle may cover several maps. `second-edition.test.ts` has the robot read the whole book, from the first page to the last. `finale.test.ts` compares the game before the last door with the game after the credits, flag by flag, for both endings.

`tests/content/awards.test.ts` wins each of the forty awards with real commands, and just misses it once. `playthrough/latecomer.test.ts` has the robot go back from the end of the story to everything it had left out, so that nothing can be missed for good. If it finds no way, it says where it got stuck. `tests/content/saves.test.ts` says for every kept save which awards it proves.

**If a new secret or quest sets a flag, add a stop to the route.** The test names the flag that nobody reached. A stop can be a visit, a level to reach, something to buy for somebody else, or a round trip that is repeated until a flag is set.

## Old saves

The files in `tests/saves` were written by earlier versions of the game and must open for ever. See [save format](save-format.md#kept-saves).

## Screenshots

Approved pictures are in `tests/e2e/pictures`. After a change you wanted, look at the new picture before you accept it:

```bash
npx playwright test --update-snapshots
```

The tests ask for less motion, so water, arrows and the logo stand still. The words on the touch buttons are left out, because they use the font of the device (`tests/e2e/pictures.css`). For the same reason there are no pictures of the boxes that belong to the page, such as the one for reports: `report.spec.ts` and `phone.spec.ts` check what is in sight there.

## Pictures that are left out

The game [does not draw a picture](performance.md#draw-only-what-changes) that would look like the last one. `PixelGuard` in `tests/browser/guard.ts` makes sure of it. In every browser test it has each of those pictures drawn all the same and compares every pixel. One that differs fails the test and says after which words it was.

`guard.test.ts` goes through snow, water, menus and a battle, and then hides a change from the game on purpose, to show that the guard sees it.

## Light that flashes

Quick flashes can make people ill, so an award may not flash. `FlashMeter` in `tests/browser/flashes.ts` measures how bright every picture of a small, a big and the largest show is, as a whole and in squares, and counts like [WCAG 2.3.1](https://www.w3.org/TR/WCAG22/#three-flashes-or-below-threshold). The whole screen may never flash, and no square more than twice in a second. The guideline allows three times. In the end, the test turns the screen white for a moment, to show that the meter sees it.

## Pictures that are not there

Most pictures are [only unpacked while they are needed](performance.md#pictures-stay-packed). Every browser test fails if something is drawn before its picture has come. `pictures.test.ts` also visits every map, looks at every enemy in all its shapes, and lets a picture arrive late on purpose.

## Firefox and Safari

GitHub also plays the first adventure, the journeys with own keys and with the map, the loading page, the reports and the tests for phones in Firefox and in WebKit, which is the engine of Safari. The job `browsers` in `.github/workflows/check.yml` does it. Pictures are only compared in Chromium, because every browser draws letters differently. One test looks everywhere whether they are the right way up. If anything fails, the version does not go online.

To do the same on your own computer, install both browsers once:

```bash
npx playwright install firefox webkit
```

```bash
OTHER_BROWSERS=yes npm run test:e2e -- --project firefox --project webkit --project iphone
```

A push to the branch `next` runs all checks and puts nothing online. That is the place to try something that may behave differently on another computer.

## Hours of play

`endurance.spec.ts` travels from shrine to shrine, walks into fights and opens every page of the menu, for as many minutes as you like. Each time it is back in Hearthmere, it counts what the page holds on to: memory, pictures on the graphics card, and how much work one picture is. None of it may grow from round to round. It is skipped unless you ask for it:

```bash
LONG_PLAY=40 npm run test:e2e -- endurance.spec.ts
```

## How large the game is

`loading.spec.ts` adds up everything a first visit downloads, and fails above 2 MB. If you reach the limit, look at the pictures first: they are written with a list of 32 colours, which is an eighth of what full colours take.

How much it draws and how much memory pictures take has [a budget, too](performance.md#the-budget).

## Without a connection

`offline.spec.ts` starts its own small web server, `site.ts`, which behaves like GitHub Pages. It then switches the server off, gives it a new version, or half of one, and looks at what the player gets. All other browser tests block the worker, so that they always see the files of the last build.

After every push, `live.spec.ts` does the same with [the game that is online](hosting.md#github-pages). On your own computer it is skipped.

## Small worlds

Tests of rules use the tiny map in `tests/helpers/world.ts`, not the real village. Changing the story therefore never breaks them.

## Reports

No test may reach the real GitHub, or everybody would see what it wrote there. `tests/unit/service` gives the service a pretend one, with a key that is made for each run. `report.spec.ts` catches everything that is meant for github.com, and makes sure that the game sends nothing by itself.

## Mistakes to avoid

Do not run `npm run build` while the browser tests are running. It writes the pictures anew that the tests are reading, and every one of them fails.

`fc.assert` returns a promise. Without `await`, a failing property would go unnoticed. Lint catches it.
