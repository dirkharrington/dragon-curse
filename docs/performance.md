# Performance

How the game stays light: on the processor, on memory, and on the way to the player.

## What version 1.3 has changed

@@TABLE@@

A slow phone here means one processor of an ordinary computer, slowed down six times, without a graphics card. A real device shows other numbers, but they go in the same direction. Every number is the middle one of five.

## How it works

### Draw only what changes

The browser asks for a new picture with `requestAnimationFrame`, 60 times a second or as often as the screen can show one. The game thinks in every one of these frames, but it only draws if the picture would look different.

`Changes` in `src/game/ui/changes.ts` finds that out. It walks through everything that is about to be drawn and compares it with the last picture: place, size, colour, text, camera. So no screen has to say that it has changed something, and none can forget to. `FrugalGame` asks it in every frame.

- **When in doubt, it draws.** That goes for fades, shakes, a window of another size, a page that comes back to the front, and for every kind of thing it does not know.
- **While something moves, it stops looking at the first difference.** The picture has to be drawn anyway.
- **It cannot see inside a picture.** Whoever fills one with something else calls `FrugalGame.redraw()`.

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
| Pictures drawn with the menu open, or on the title screen | None |
| Pictures drawn in a second in a house or a village, while the player stands still | 25 of 60 |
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

This measures everything in the table five times and shows the middle values. It takes about three minutes. Do nothing else on the computer meanwhile. `ADDRESS=http://localhost:4198` measures another build that is served there, such as an older version. Always compare two builds on the same computer and on the same day.

Whether hours of play slow the game down is [another test](testing.md#hours-of-play).
