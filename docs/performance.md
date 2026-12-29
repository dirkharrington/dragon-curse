# Performance

How the game stays light: on the processor, on memory, and on the way to the player.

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
- **It cannot see inside a picture.** Whoever fills one with something else calls `FrugalGame.redraw()`.

A window that is being resized tells about it many times between two pictures. The game remembers that and fits the picture once, in the next frame.

Sound does not follow `requestAnimationFrame`. It is planned ahead by the clock of the sound card, which is more exact and goes on while a frame is late.

### Nothing to throw away

Objects that live for one frame have to be collected, and that shows as a stutter. So whatever runs in every frame changes what is there instead of making it anew: the snow, the people, the row of numbers in `Changes`. The ground of a map lies on the graphics card as one piece. Water changes when its moment comes, about twice a second, and not in every frame.

A page of the menu keeps its parts. `PageBoard` builds only those again that show something else, so moving the cursor changes the list and the text below it.

The first menu takes longest, because the browser has never run that part of the program. `FieldScene` builds it once while the screen is still dark.

### Pictures stay packed

`Pictures` in `src/game/ui/pictures.ts` keeps all files as they came, and unpacks one when it goes to the graphics card. That happens outside the main thread, so nothing waits for it. What is seen behind a battle comes shortly before the battle and goes after it, because only one of the 32 is ever seen.

Phones take the graphics memory away from pages that nobody looks at. Then the files are unpacked once more.

### A small program

`tools/vite/smallPhaser.ts` builds Phaser from its sources, without physics and sound. The story is handed over as data (`JSON.parse`), which browsers read faster than a program.

## The budget

`tests/e2e/budget.spec.ts` fails if the game gets heavier. It counts instead of measuring time, because no two computers are equally fast.

| What | Limit |
|---|---|
| Pictures drawn on the title screen, in a house or with the menu open, while nothing moves | None |
| Pictures drawn in a second beside water | 5 of 60 |
| Pictures in the memory of the graphics card | 15 MB |
| The program, packed for the way to the player | 740 KB |

Two more limits are elsewhere: `pages.test.ts` counts what is built when a cursor moves, and `loading.spec.ts` [adds up the first visit](testing.md#how-large-the-game-is).

Whether a picture may be left out is checked by the [pixel guard](testing.md#pictures-that-are-left-out).

## Measuring again

```bash
npm run build
```

```bash
SPEED=5 npx playwright test --trace off --workers 1 --project=desktop tests/e2e/speed.spec.ts
```

This measures the times and the memory five times and shows the middle values, with the lowest and the highest. It takes about three minutes. Do nothing else on the computer meanwhile. `ADDRESS=http://localhost:4198` measures another build that is served there, such as an older version. Always compare two builds on the same computer and on the same day.

Whether hours of play slow the game down is [another test](testing.md#hours-of-play). After twelve minutes of travelling with 31 battles, version 1.3 held as much memory as at the start, and a frame took 1.0 ms of work, compared with 5.2 ms in 1.2.
