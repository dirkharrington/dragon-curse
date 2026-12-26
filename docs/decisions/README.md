# Decisions

Each entry says what was decided, why, and what it costs.

## Rules are separate from drawing

**Decided:** `core` is a function from a state and a command to a new state and events.
**Why:** Rules can be tested in milliseconds, a robot can play the whole game without graphics, and any bug can be repeated from its seed.
**Cost:** A presenter has to turn events back into time and movement.

## Phaser 4 for drawing

**Decided:** Phaser 4.3 draws maps, sprites and text. Its keyboard, gamepad and sound parts are switched off.
**Why:** Maps, sprites and cameras are solved problems. Input and sound are small enough to own, and owning them lets one test cover every device.
**Cost:** Phaser is most of the download, about 430 KB compressed.

## Pictures and music are made by code

**Decided:** Pictures are drawn by TypeScript in `tools/art` with a palette of 32 colours. Music is lists of notes.
**Why:** Everything is original, looks alike, and can be reviewed and changed like other code.
**Cost:** Detailed pictures are more work than in a paint program. Any picture can therefore be [replaced by a file](../art-and-audio.md#replacing-a-picture).

## Content is YAML, checked when the game is built

**Decided:** Story and maps are text files with a strict shape.
**Why:** Writing dialogue should not need programming, and a mistake should stop the build, not the player.
**Cost:** A small reader and checker has to be maintained.

## 100% coverage, except for drawing

**Decided:** Rules, content, input, sound, presenters and tools need 100% of lines and branches. Scenes and UI need 90%.
**Why:** Drawing code can run without looking right, so a full score there would promise too much. Screenshots and tests that play the game check it better.
**Cost:** Code that can never run has to be removed, or written so that it cannot exist.

## TypeScript 6, not 7

**Decided:** TypeScript stays at 6.0.
**Why:** The lint tools do not support 7 yet.
**Cost:** Checking types is slower than it could be. Look at this again when `typescript-eslint` supports 7.
