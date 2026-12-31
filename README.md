# Dragon Curse

A role-playing game for the browser, in the spirit of the 16-bit classics. Rowan, a blacksmith's apprentice, only meant to deliver a sword to the castle. Then a dragon came for the king.

![The title screen: a dragon over a castle at dusk](tests/e2e/pictures/title.png)

His way leads from the smithy across a forest that forgets its own paths, a lighthouse that lies, a city where people are numbers, a temple under the desert, a glacier where everybody is asleep and the crater of the dragon to the tower of the wizard.

- **Seven chapters and two endings**, about ten hours long, and more if you look into every corner
- **Three companions**, and battles in turns in which you give the orders
- **Thirteen bosses.** Each of them wants to be understood before it is beaten, and once more after an ending, when all of them have learned something new
- **Forges** that make weapons, armour, shields and charms better, and give them something of their own
- **A ship**, eighteen side quests, and fifty secrets
- **A map** that fills in as you walk, and keeps quiet about secrets
- **Forty awards** that stay with you, whichever game you play
- Plays in any new browser on a computer, a tablet or a phone, with keyboard, gamepad, mouse or finger, and **without a connection** after the first visit

| | |
|---|---|
| ![Hearthmere, a village with a well and a market stall](tests/e2e/pictures/village.png) | ![A battle against Gnawbrand, a rat the size of a cart](tests/e2e/pictures/boss.png) |
| ![Rowan and Wren in Thornwood](tests/e2e/pictures/party-field.png) | ![The forge, where an iron sword gets better](tests/e2e/pictures/forge.png) |
| ![The Homeward on the Grey Sound](tests/e2e/pictures/ship.png) | ![Four heroes against three creatures in the snow](tests/e2e/pictures/battle-four.png) |

## Play it

**[Play in the browser](https://dirkharrington.github.io/dragon-curse/).** After the first visit it also opens without a connection, and you can [put it on a home screen](docs/player-guide.md#without-a-connection).

To run it from this repository instead, you need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
npm install
```

```bash
npm run dev
```

Then open the address it prints.

| | Keyboard | Gamepad | Touch |
|---|---|---|---|
| Walk, move the cursor | Arrow keys or WASD | Either stick or directional pad | Arrow buttons |
| Talk, search, confirm | Enter, Space, Z or E | Bottom button | OK, or tap the picture |
| Menu, back | Escape, Backspace or X | Right button or Start | Menu |
| Open and close the map | M | Select | In the menu |

With a mouse, click what you want. The arrow in the upper left corner goes back.

Every key and every button can be changed under Settings: [on a keyboard or a gamepad](docs/player-guide.md#your-own-keys), and [on a touch screen](docs/player-guide.md#your-own-touch-buttons).

The [player guide](docs/player-guide.md) explains battles, gear and saving, without spoilers. If something is wrong, choose **Report a problem** under Settings, or see [how to report a mistake](docs/reporting-mistakes.md). [The changelog](CHANGELOG.md) says what is new, and [the roadmap](docs/roadmap.md) what comes next.

## Work on it

| Command | What it does |
|---|---|
| `npm run check` | Lint, types, content, docs, all tests with coverage and the build, in about eight minutes. Run it before you push |
| `npm run lint`, `npm run types` | Style, layer rules and types |
| `npm test` | All tests with coverage |
| `npm run test:e2e` | Plays the built game in Chromium. Needs `npm run build` first |
| `npm run test:mutation` | Breaks the rules on purpose, over 3,000 times, and counts how often a test notices. Takes about half an hour |
| `npm run content:check` | Looks for broken references and dead ends in the story and the maps |
| `npm run playthrough` | Lets a robot play the game to the end, on every route |
| `npm run balance` | Fights every battle many times over, and complains if one is too hard or too easy |
| `npm run docs:build` | Writes the [reference pages](docs/reference/items.md) again |

| To learn about | Read |
|---|---|
| How the code fits together | [Architecture](docs/architecture.md) |
| Why it was built this way | [Decisions](docs/decisions/README.md) |
| Adding people, maps, dialogue and items | [Content guide](docs/content-guide.md) |
| The palette, sizes and replacing pictures | [Art and audio](docs/art-and-audio.md) |
| Running and writing tests | [Testing](docs/testing.md) |
| How the game stays light, and how to measure it | [Performance](docs/performance.md) |
| Putting the game online, and how it works offline | [Hosting](docs/hosting.md) |
| How a report becomes an issue, and how to set that up | [Reports from the game](docs/bug-reports.md) |
| What a save looks like, and how old ones stay readable | [Save format](docs/save-format.md) |
| What the functions in `src/core` do | [The rules](docs/reference/api/README.md) |
| The story to its end, the walkthrough and all secrets (spoilers) | [Story bible](docs/story-bible.md), [secrets and walkthrough](docs/secrets-and-walkthrough.md) |
| Every item, skill, enemy and map (spoilers) | [Items](docs/reference/items.md), [skills](docs/reference/skills.md), [enemies](docs/reference/enemies.md), [maps](docs/reference/maps.md), [balance](docs/reference/balance.md) |

## Rights

© 2026, all rights reserved. Everybody may play the game and read its code. Nobody may copy, change or sell the code, the story, the pictures or the music without asking first.

[Phaser](https://phaser.io), which the game is built on, belongs to others and has [a licence of its own](https://github.com/phaserjs/phaser/blob/master/LICENSE.md). A copy of it lies next to the finished game, in `licences-of-others.md`.

Names, places, pictures and music are original. Every picture is drawn by code in [`tools/art`](tools/art), and all music is played by a small synthesiser.
