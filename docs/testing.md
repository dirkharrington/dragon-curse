# Testing

| Kind | Folder | What it proves |
|---|---|---|
| Unit | `tests/unit` | Every rule, tool and presenter does what it says |
| Property | `tests/property` | Rules hold for 1,000 rounds of random play each |
| Content | `tests/content` | The real story and maps have no broken references or dead ends |
| Browser | `tests/browser` | Input, sound and every screen work in Chromium |
| End to end | `tests/e2e` | A robot plays the built game with the keyboard, and screens look as approved |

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

## Coverage

Everything needs 100% of lines, branches and functions, except scenes and UI, which need 90%. [Why](decisions/README.md#100-coverage-except-for-drawing). The report is in `coverage/index.html`.

## The robot player

`tests/e2e/player.ts` runs the same rules next to the browser. It finds its own way across the map, and checks that the game says exactly what the rules say, page by page. It reads the text the game gives to screen readers, so that text is tested too.

```ts
const player = await Player.begin(page);
await player.use(4, 4, 'right'); // stand to the right of 4, 4 and press the button
await player.walkTo(6, 8);
```

## Screenshots

Approved pictures are in `tests/e2e/pictures`. After a change you wanted, look at the new picture before you accept it:

```bash
npx playwright test --update-snapshots
```

The tests ask for less motion, so water, arrows and the logo stand still. The words on the touch buttons are left out, because they use the font of the device (`tests/e2e/pictures.css`).

## Small worlds

Tests of rules use the tiny map in `tests/helpers/world.ts`, not the real village. Changing the story therefore never breaks them.

## Mistakes to avoid

`fc.assert` returns a promise. Without `await`, a failing property would go unnoticed. Lint catches it.
