# Dragon Curse

A role-playing game for the browser, in the spirit of the 16-bit classics. Rowan, a blacksmith's apprentice, only meant to deliver a sword to the castle. Then a dragon came for the king.

![The title screen: a dragon over a castle at dusk](tests/e2e/pictures/title.png)

**The game is being built in milestones.** Right now you can walk around the village of Hearthmere, talk to everyone and find the first secret. Battles come next. [The changelog](CHANGELOG.md) says what works today.

## Play it

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
npm install
```

```bash
npm run dev
```

Then open the address it prints.

| | Keyboard | Gamepad | Touch |
|---|---|---|---|
| Walk, move the cursor | Arrow keys or WASD | Stick or directional pad | Arrow buttons |
| Talk, search, confirm | Enter, Space, Z or E | Bottom button | OK, or tap the picture |
| Menu, back | Escape, Backspace or X | Right button or Start | Menu |

## Work on it

| Command | What it does |
|---|---|
| `npm run check` | Everything below except the end-to-end tests. Run it before you push |
| `npm run lint`, `npm run types` | Style, layer rules and types |
| `npm test` | All tests with coverage |
| `npm run test:e2e` | Plays the built game in Chromium. Needs `npm run build` first |
| `npm run content:check` | Looks for broken references and dead ends in the story and the maps |
| `npm run docs:build` | Writes the [reference pages](docs/reference/items.md) again |

| To learn about | Read |
|---|---|
| How the code fits together | [Architecture](docs/architecture.md) |
| Why it was built this way | [Decisions](docs/decisions/README.md) |
| Adding people, maps, dialogue and items | [Content guide](docs/content-guide.md) |
| The palette, sizes and replacing pictures | [Art and audio](docs/art-and-audio.md) |
| Running and writing tests | [Testing](docs/testing.md) |

Names, places, pictures and music are original. Every picture is drawn by code in [`tools/art`](tools/art), and all music is played by a small synthesiser.
