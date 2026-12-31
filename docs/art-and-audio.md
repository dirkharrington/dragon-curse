# Art and audio

## Sizes

| What | Pixels |
|---|---|
| Screen | 384 x 216, enlarged by whole numbers |
| Ground tile | 16 x 16 |
| Character | 16 x 24, three frames in each of four directions |
| Prop | Any size. Its base covers whole tiles |
| Wild creature | About 48 to 68 on each side, facing left |
| Boss | Up to about 136 x 135. The dragon in the air is wider, and lower |
| Battle background | 384 x 216. The middle stays calm, because enemies stand there |

If a whole number would leave too much of the window empty, the picture fills it instead. Phones and other dense screens do this sooner.

## Palette

All pictures share the 32 colours in `src/content/palette.ts`. They come in families from dark to light, such as `leaf0` to `leaf4`. The menus use the same colours through `src/game/ui/theme.ts`.

Because there are so few of them, `tools/art/png.ts` writes every file as a list of colours and one byte for each pixel. Any program can open such a file.

## How pictures are made

`npm run assets` draws everything into `public/assets`. It runs by itself before `dev`, `build` and `test`, and does nothing if neither the drawing code, nor a picture, nor a map has changed since the last time.

| Tool in `tools/art` | Use it for |
|---|---|
| `canvas.ts` | Rectangles, lines, polygons, outlines, and pictures written as rows of letters |
| `sculpt.ts` | Round things. You place balls of a material, and it lights and shades them |
| `characters.ts` | People: a shared body, with hair, clothes and extras for each |
| `props.ts`, and `woodProps.ts`, `iceProps.ts` and so on | Things on the map, with a file for every region |
| `ship.ts` | The Homeward, at the pier and at sea |
| `tiles.ts`, and `woodTiles.ts`, `iceTiles.ts` and so on | The ground, in the same way. In the Vale, one tile stands for a whole field or hill |
| `enemies.ts`, `woodEnemies.ts`, `iceEnemies.ts` and so on, `bosses.ts` | Everything that fights. The picture has the id of the enemy. `allEnemies.ts` puts them together |
| `backdrops.ts`, `coastBackdrops.ts`, `iceBackdrops.ts` and so on, `title.ts` | Pictures that fill the screen |
| `ui.ts` | Cursors, frames and marks |
| `awardArt.ts` | The awards and their frames. Most show something from the world, cut out and made larger or smaller by hand |
| `icon.ts` | The dragon's head that stands for the game on a home screen |

The font is drawn in `tools/art/glyphs.txt`, where `#` is ink. A letter the font lacks fails the content check.

Where a picture goes depends on when it is seen:

| Picture | Where it goes |
|---|---|
| People, windows and marks, and things that stand in several parts of the world | On one sheet, `sprites.png` |
| Things that only stand in one part of the world | On the sheet of that part |
| Enemies, and what is seen behind a battle | Alone |

All but the first are in `others.bin`, one file behind the other. `pictures.json` says where each begins, and what lies where on the sheets. The game [unpacks them when they are needed](performance.md#pictures-stay-packed).

`tools/art/sheets.ts` finds out from the maps where a thing stands, so nobody has to say it. If you put a thing on a map while `npm run dev` is running, run `npm run assets` as well: it may have to go on another sheet.

## Drawn while the game runs

Snow, ash, and what flies and shines when somebody wins an award are not pictures. The game draws them itself: `src/game/ui/weatherLayer.ts` and `src/game/ui/awardShow.ts`. It draws everything on a screen of 384 by 216 dots and enlarges that, so their dots are as large as those of the pictures. An award needs no picture for its show. The rays and sparks have the colour of its frame.

## Replacing a picture

Save a PNG in `art/overrides`, named after the picture with `__` instead of `/`. For example, `prop__oak.png` replaces `prop/oak`, and `character__rowan__down__0.png` replaces one frame of Rowan. Colours are matched to the palette. A name that fits nothing stops the build.

## Sound

`src/platform/audio/synth.ts` has four voices: `square`, `soft`, `triangle` and `noise`. Volumes in the settings go from 0 to 10. How to write songs is in the [content guide](content-guide.md#music).
