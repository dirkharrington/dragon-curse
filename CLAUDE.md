# Working on Dragon Curse

A browser RPG in TypeScript and Phaser 4. Read [the architecture](docs/architecture.md) before changing code.

## Rules

- **Layers.** `src/core` holds rules only: no Phaser, no browser, no imports from other layers. ESLint and `tsconfig.core.json` enforce it.
- **State.** Change the game only through `perform(content, state, command)`. State is plain data and is never changed in place.
- **Randomness.** Roll with `Dice` from the saved state. Never use `Math.random` in `core`.
- **Content is data.** Story, maps and music are YAML files in `src/content`. Do not write dialogue in code.
- **Screens.** Take every colour, size and distance from `src/game/ui/theme.ts`, and build from the pieces in `src/game/ui`. Put logic into a presenter, which is tested without a browser.
- **Phaser is version 4.** It differs from 3. Its own guides are in `node_modules/phaser/skills`.
- **Tests first.** Start every bug fix with a failing test. Coverage must stay at 100% for everything but scenes and UI.
- **Saves live for ever.** If `GameState` changes shape, follow [the save format](docs/save-format.md#changing-the-format). Never touch the files in `tests/saves`.
- **Fights are measured.** After changing enemies, skills, gear or prices, run `npm run balance` and `npm run playthrough`.
- **Frames are counted.** The game [draws only what changes](docs/performance.md). Make no objects in `update`, and call `redraw()` after filling a texture. `tests/e2e/budget.spec.ts` holds the limits.
- **`fc.assert` returns a promise.** Always await it, or the test checks nothing.
- **Every push to `main` goes online.** The job `publish` puts the tested build on [GitHub Pages](docs/hosting.md). A new file in `public` is kept for offline play by itself. Never load anything from another site. The only thing ever sent to one is [a report](docs/bug-reports.md), when somebody presses the button for it.

## Before you push

Run `npm run check`, then `npm run test:e2e`. If a picture changed on purpose, look at it, then run `npx playwright test --update-snapshots`.

Versions are pinned on purpose. TypeScript stays at 6 until the lint tools support 7.
