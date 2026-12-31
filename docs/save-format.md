# Save format

A save is the whole [state of the game](architecture.md#state) as text. `src/core/save/save.ts` writes and reads it.

```json
{
  "game": "dragon-curse",
  "version": 3,
  "checksum": "5f0c2a9be1d47733",
  "data": "{\"state\":{…},\"seconds\":1440,\"savedAt\":1798243200000}"
}
```

| Field | Meaning |
|---|---|
| `game` | Tells our saves from any other text |
| `version` | The version of the format, not of the game |
| `checksum` | A short number made from `data`. If it does not match, the save is damaged |
| `data` | The save itself, as text inside the text, so that the checksum covers exactly what was written |
| `seconds`, `savedAt` | Time played, and when it was saved, in milliseconds since 1970 |
| `awards` | In `data` as well, since 1.8.0: the IDs of [the awards](#awards) that the player had by then. Older saves have none |

An exported save is the same text in Base64, in lines of 64 letters. Spaces and line breaks do not matter when it is pasted.

## Where saves are kept

In the browser's `localStorage`, under `dragon-curse/save-1` to `save-3` and `dragon-curse/autosave`. If the browser refuses, saves last until the page is closed, and the game says so.

## What happens when a save is read

1. A wrong `game`, a wrong checksum or broken text: the save is **damaged**. The game says so and never crashes.
2. A higher `version` than the game knows: the save is **newer**. The game says that too, and leaves it alone.
3. A lower `version`: every step in `UPGRADES` runs in turn, until the save is up to date.
4. The save is fitted to the content of today. Items, gear and heroes that no longer exist are dropped, and health is never above its maximum. If the party would stand inside a wall, it starts at its last shrine. What was seen of a map that is gone, or that has another size now, is forgotten, so that map fills in again.

A game can only be saved when nothing is going on: not in a battle, and not in the middle of a conversation.

## Changing the format

Adding an item, a map or a story flag needs nothing. Raise the version only if `GameState` itself changes shape:

1. Raise `SAVE_VERSION`.
2. Add the step from the old version to `UPGRADES`, under the old number. A step gets the save, and the content of today.
3. Run the tests. Those in `tests/content/saves.test.ts` open every save in `tests/saves`.

| Version | Since | What the step does |
|---|---|---|
| 1 | 0.2.0 | |
| 2 | 0.3.0 | Every piece of gear gets `level: 0` and `temper: null`, and the count of beaten creatures starts empty |
| 3 | 1.5.0 | It is the first game, `journey: 1`. In `seen` stand the places whose shrine the party knows, with nothing seen of them yet. Whoever opens the save sees what is around them at once |

## What has been seen

`seen` holds a text for every map the party has been to, such as `50x30:AAB4_…`: the size of the map, and then what has been on the screen. Two by two squares make a block, row by row, and every letter stands for six blocks, the first one in its lowest bit. The letters are `A` to `Z`, `a` to `z`, `0` to `9`, `-` and `_`, for 0 to 63.

A place is known as soon as it has a text in `seen`, even if every letter of it is `A`.

Square by square, it would make the save of a finished game twice as long, and then it would not fit into [a report](bug-reports.md) any more. `src/core/world/sight.ts` reads and writes it.

## Awards

Awards belong to the player, not to a game. So they are no part of `GameState`, and they have an entry of their own: a list of IDs in `dragon-curse/awards`.

- `AwardShelf` in `src/game/presenters/awards.ts` writes it at once whenever something is won, also when nobody saves.
- When the game opens, it looks through all four slots and adds what those games prove. The same happens with a save that is brought in.
- Every save takes the list along, so that an exported one carries it to another device. Older versions of the game do not look at it. That is why the version of the format is still 3.
- A second entry, `dragon-curse/awards-untold`, holds those that no sign has told about yet. So nothing gets lost when somebody closes the page too early.
- An entry that cannot be read counts as empty, and what the saves prove comes back by itself. IDs that this version does not know, because a later one wrote them, are kept.

So **the ID of an award never changes**, and no award is ever taken out.

## Kept saves

At the end of every milestone, and of every chapter that goes online before, a robot plays the game and its last save is kept:

```bash
npm run saves:keep -- milestone-2
```

**Never change or delete a file in `tests/saves`.** They stand for the saves of real players.
