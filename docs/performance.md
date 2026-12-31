# Performance

How the game stays light: on the processor, on memory, and on the way to the player.

## What version 1.6 has changed

| | 1.5 | 1.6 |
|---|---|---|
| Pictures on the graphics card, walking | 14.5 MB | **8.1 MB** |
| Pictures on the graphics card, in a battle | 14.8 MB | **8.4 MB** |
| The program and its data in memory | 14.4 MB | **10.9 MB** |
| The program, packed for the way to the player | 725 KB | **398 KB** |
| Until the title screen, on a slow phone | 1440 ms | 1320 ms |
| The same with a slow connection | 4080 ms | 3840 ms |
| From a step until another part of the world is there | 449 ms | 467 ms |
| From a step until a battle is there | 1027 ms | 1016 ms |

Everything that a first visit downloads is still 1.4 MB. It is only divided in another way. The times are those of a slow phone, [as explained below](#what-version-13-has-changed). The last two lines are the same within what one measurement differs from the next, although there is something to unpack behind that door now: the screen needs 180 ms to go dark, and that is enough. All other times are as they were.

## What an award costs

| On a slow phone | 1.8 |
|---|---|
| Longest frame, an award at the top of the map | 26 ms |
| Longest frame, 26 awards that fill the screen | 33 ms |
| Longest frame, opening the menu for the first time, on the same day | 35 ms |

While a show moves, every picture is drawn. The rays of a big one come to rest after five seconds, and from then on only the small arrow blinks, which takes five pictures a second.

## What version 1.3 has changed

| On a slow phone | 1.2 | 1.3 |
|---|---|---|
| Until the title screen | 2130 ms | **1390 ms** |
| Processor busy, standing in a house | 47% | **13%** |
| Processor busy, standing in the village | 65% | **17%** |
| Processor busy, with the menu open | 70% | **12%** |
| Pictures drawn in a second in all three | 60 | **0** |
| Longest frame, opening the menu for the first time | 68 ms | **36 ms** |
| Longest frame, opening the items for the first time | 42 ms | **29 ms** |
| Longest frame, moving a cursor | 19 ms | **15 ms** |
| Longest frame, closing the menu | 16 ms | **9 ms** |
| Longest frame, opening the menu again | 14 ms | 18 ms |

| Memory | 1.2 | 1.3 |
|---|---|---|
| Pictures on the graphics card | 25.7 MB | **14.5 MB** |
| The program and its data | 15.4 MB | **14.2 MB** |
| Thrown away in every frame while walking | 82 KB | **27 KB** |

| Building | 1.2 | 1.3 |
|---|---|---|
| From a push until the game is online | 14 min | **7 min** |
| From a push until every check is done | 43 min | **9 to 12 min** |
| `npm run check` with four processors | 12 to 17 min | **8 min** |
| The program, packed for the way to the player | 786 KB | **714 KB** |

**One thing has become slower.** Opening the menu a second or later time takes a few milliseconds longer. The game now draws so rarely that the browser does not polish that part of the program as thoroughly.

A slow phone here means one processor of an ordinary computer, slowed down six times, without a graphics card. A real device shows other numbers, but they should go in the same direction. Both versions were measured eight times, in turns and on the same day. The same computer is up to a fifth faster or slower from one hour to the next, so only the difference between two columns means something. The longest frames vary most, some by half.

## How it works

### Draw only what changes

The browser asks for a new picture with `requestAnimationFrame`, 60 times a second or as often as the screen can show one. The game thinks in every one of these frames, but it only draws if the picture would look different.

`Changes` in `src/game/ui/changes.ts` finds that out. It walks through everything that is about to be drawn and compares it with the last picture: place, size, colour, text, camera. So no screen has to say that it has changed something, and none can forget to. `FrugalGame` asks it in every frame.

- **When in doubt, it draws.** That goes for fades, shakes, a window of another size, a page that comes back to the front, and for every kind of thing it does not know.
- **While something moves, it stops looking at the first difference.** The picture has to be drawn anyway.
- **It draws the last picture twice.** WebKit is sometimes one picture behind. While something moves, nobody can tell, but once everything rests, the screen would stay as it was just before the end: a title that is still a little dark, or a cursor on the line above.
- **It cannot see inside a picture.** Whoever fills one with something else calls `FrugalGame.redraw()`.

A window that is being resized tells about it many times between two pictures. The game remembers that and fits the picture once, in the next frame.

Sound does not follow `requestAnimationFrame`. It is planned ahead by the clock of the sound card, which is more exact and goes on while a frame is late.

### Nothing to throw away

Objects that live for one frame have to be collected, and that shows as a stutter. So whatever runs in every frame changes what is there instead of making it anew: the snow, the people, the row of numbers in `Changes`. The ground of a map lies on the graphics card as one piece. Water changes when its moment comes, about twice a second, and not in every frame.

A page of the menu keeps its parts. `PageBoard` builds only those again that show something else, so moving the cursor changes the list and the text below it.

The first menu takes longest, because the browser has never run that part of the program. `FieldScene` builds it once while the screen is still dark.

### Pictures stay packed

`Pictures` in `src/game/ui/pictures.ts` keeps all files as they came, and unpacks one when it goes to the graphics card. That happens outside the main thread, so nothing waits for it.

| Pictures | In the memory of the graphics card |
|---|---|
| People, windows, and things that stand in several parts of the world | Always, 3.0 MB |
| Things that only stand in one part of the world | While the party is there, 0.5 to 1.2 MB |
| Enemies, and what is seen behind a battle | During the battle, 0.3 MB or more |

`src/game/presenters/pictures.ts` says what a map or a battle needs, with every shape an enemy can take in it. `prepare` is called when the screen begins to go dark, and once more when it is dark. If something is still missing then, the screen stays dark until it has come. If a picture is broken, the game goes on without it.

[Which sheet a thing is on](art-and-audio.md) follows from the maps.

Phones take the graphics memory away from pages that nobody looks at. Then the files are unpacked once more.

### A small program

`tools/vite/smallPhaser.ts` builds Phaser from its sources, without physics and sound. The maps, the story and the music are three files of their own. The page asks for them together with the program, so that nobody waits for one after the other, and browsers read data faster than a program. Their names have a checksum in them, so a new program never gets an old story.

## The budget

`tests/e2e/budget.spec.ts` fails if the game gets heavier. It counts instead of measuring time, because no two computers are equally fast.

| What | Limit |
|---|---|
| Pictures drawn on the title screen, in a house or with the menu open, while nothing moves | None |
| Pictures drawn in a second beside water | 8 of 60 |
| Pictures in the memory of the graphics card, walking and in a battle | 10 MB |
| The program, packed for the way to the player | 450 KB |

Two more limits are elsewhere: `pages.test.ts` counts what is built when a cursor moves, and `loading.spec.ts` [adds up the first visit](testing.md#how-large-the-game-is).

Whether a picture may be left out is checked by the [pixel guard](testing.md#pictures-that-are-left-out).

## Measuring again

```bash
npm run build
```

```bash
SPEED=5 npx playwright test --trace off --workers 1 --project=desktop tests/e2e/speed.spec.ts
```

This measures the times and the memory five times and shows the middle values, with the lowest and the highest. It takes about four minutes. Do nothing else on the computer meanwhile. `ADDRESS=http://localhost:4198` measures another build that is served there, such as an older version. Always compare two builds on the same computer and on the same day, and in turns. Single frames differ so much that a difference of a few milliseconds means nothing.

Whether hours of play slow the game down is [another test](testing.md#hours-of-play). After twelve minutes of travelling with 31 battles, version 1.3 held as much memory as at the start, and a frame took 1.0 ms of work, compared with 5.2 ms in 1.2.
