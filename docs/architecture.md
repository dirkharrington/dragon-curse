# Architecture

The rules of the game know nothing about the screen. A command goes in, and a new state comes out with a list of what happened. The screen only plays that list.

```
 keyboard, gamepad, touch
          |
          v
   scenes and UI  --- command --->  core: perform(content, state, command)
   (Phaser)       <--- events ----  returns { state, events }
          |                                   ^
          v                                   |
   speakers, storage                  content: maps, scripts, enemies, items
```

## Layers

| Folder | Holds | May use |
|---|---|---|
| `src/core` | Rules: walking, scripts, battles, items, shops, the forge, saves, randomness | Nothing else |
| `src/content` | Maps, dialogue, enemies, skills, items, music | Types from `core` |
| `src/platform` | Storage, input, sound, spoken words, offline play, and boxes in front of the game | `core` |
| `src/game/presenters` | What a screen shows, as plain classes | `core`, `content` |
| `src/game/scenes`, `src/game/ui` | Drawing with Phaser | All of the above |
| `tools` | Builds pictures, content and docs before the game runs | Anything. Never shipped |
| `service` | Turns reports into issues on GitHub. It runs on Cloudflare, and [is not part of the game](bug-reports.md) | Nothing else |

`src/main.ts` puts these together for the page. `src/worker.ts` is the only other program: it keeps the game on the device, so that it [opens without a connection](hosting.md#playing-offline).

Two checks keep the layers apart. ESLint forbids imports that cross them, and `core` is compiled without the browser's types.

## One step, from key to screen

1. `ActionState` remembers which direction is held, whichever device it came from.
2. `FieldScene` hands it to `FieldModel` in every frame.
3. When the hero is free to walk, `FieldModel` calls `perform` with a `move` command.
4. `core` returns the new state and events such as `moved`, `mapChanged` or `said`.
5. `FieldModel` plays the events one after the other: a step takes 160 ms, a door waits for the screen to fade, a line of text waits for the player.
6. `FieldScene` draws what `FieldModel` says, and never decides anything itself.
7. `FrugalGame` hands the picture to the graphics card, but only if [something on it has changed](performance.md#draw-only-what-changes).

## State

`GameState` is plain data: the position, story flags, the bag, the running script and the position of every stream of randomness. It can be stored as text at any moment, even in the middle of a battle, and goes on exactly as before. Tests check this with random play. What players save is described in [save format](save-format.md).

A battle, a running script, an open shop and an open forge are part of the state. Whichever is going on decides which commands work: nobody walks during a battle. A command that does not fit does nothing.

## Battles

A battle waits for one order from each hero. The `fight` command then plays a whole round and returns everything that happened as a list of events: who acted, what it cost, who fell. The command also says how hard the enemies hit, because that is a setting and not part of the state.

1. `Round` in `battle/fight.ts` puts everyone in order by agility, with some luck.
2. `Arena` in `battle/arena.ts` carries out the effects of skills and items. Strikes, healing and statuses are the same data for heroes, enemies and potions.
3. `beatOf` in `presenters/battleWords.ts` turns each event into words, a sound and a time.
4. `BattleModel` plays these beats one by one, and `BattleScene` draws them.

A battle that belongs to a scene has a number of `rounds`. It ends after them, and nobody can fall. It leaves no trace in the state but what the script does next.

A lesson is such a battle as well. The enemy brings its `lesson` along, one round for each order that is due, and `isPossible` refuses every other one. Whoever leads the party goes in alone, on the level of the lesson and with its bag. The real party and the real bag wait in `battle.kept` and come back at the end, whichever way it ends. So a lesson can be saved in the middle, and costs nothing. `everybody` gives the whole party, also during a lesson.

A trial is a fight that costs nothing. Its script has two ways on, for whoever wins and for whoever does not. The party begins it rested, and what it was before waits in `battle.kept`, as in a lesson. Only experience stays. A fight can also have several groups of foes, one after the other (`more`), and all of them can bring less of themselves along (`share`). The number of the group is `wave` in the battle. When the next one comes, only the foes and the count of rounds begin again.

An enemy that prepares its biggest attack stores it in the state (`prepared`). This is how the warning a turn ahead can be shown, saved and tested.

An enemy can also change with time. `movesOf` and `phaseIn` in `battle/battle.ts` say what it does in a round and in which light. The phase follows from the number of the round, so a save has nothing new to remember.

Which order somebody has taken away, and for how long, is in `words` of the battle. A `helper` stands on one side without being a fighter that can be aimed at, and follows from the number of the round.

## The party

`GameState.party` is a list, and the first hero leads. Everyone else is only a picture: `FieldModel` lets each companion walk to the square that the one in front has just left. The rules know nothing about it, so nobody can ever stand in the way, and after a door or a load they all start on one square.

## Controls

`ActionState` knows nine actions, such as `up`, `confirm` and `map`, and scenes ask for nothing else. Which key or button means which action is in `Controls`, for every device a list of jobs. `src/platform/input/keys.ts` holds the usual ones and the rules for changing them. A key goes by its place on the keyboard (`KeyboardEvent.code`), and `keyNames.ts` finds out what to call it.

The keyboard and `Gamepads` remember what each key that is held has begun, and end exactly that when it is let go. So a key may get another job while it is down.

The buttons on a touch screen are ordinary parts of the page. `TouchPad` turns fingers into actions, and `touchLayout.ts` works out how large the buttons are and where, from what was chosen and from the size of the screen. It touches nothing itself, so tests can try thousands of screens. A place is kept as a part of the free room, counted from the side the arrows are on. So it fits another screen, and swaps sides with the rest.

While somebody waits for a key, `Controls` hands them the next one instead of using it. The page with the keys asks for one with the signal `listening`, and gets it through `receive`.

## Pages

The menu, items, equipment, skills, the journal, the map, shops, the forge, saves, settings, the keys, the touch buttons and the page where something is spelled are one scene, `PageScene`. Each has a presenter based on `Page`, which says what the lines are and what choosing one does. A new page needs no drawing code. If its tabs need more room than there is, `tabsInSight` says which of them are shown next to the arrows.

The journal keeps nothing of its own. What it shows follows from the story flags and from the count of beaten creatures. That goes for the marks in [the second edition](content-guide.md#a-boss-once-more) as well.

Awards are kept [beside the saves](save-format.md#awards), because they belong to no single game. `provenBy` in `core/awards/awards.ts` says what a state proves. The few that leave no trace in it are seen by `watchFeats` in `core/awards/feats.ts`, which gets every command and its events from `Session`. Both only look on: the same game with and without them ends in the same state, and a test says so. 

What there is to see when one is won waits until nothing else is going on, and until the credits are over if the story is coming to its end. `AwardShelf.nextSign` says who shares a show. `HudScene` hangs up the small ones, from below if the hero stands where they would be, and `AwardScene` lies over the sleeping map with the big ones. In both, `AwardShow` in `presenters/awardShow.ts` is the timetable: it says what each picture, the letters and the light look like at a moment, and which sounds belong to it, with full, gentle or no motion. `AwardFigure` in `ui/awardShow.ts` draws that. A show that nobody could read comes again, also at the next visit.

The map keeps only what has been [on the screen](save-format.md#what-has-been-seen). `perform` adds to it whenever the party has moved. What is marked follows from the exits, the people and the things on a map, and from what their scripts can come to (`src/core/world/chart.ts`), so nobody enters marks by hand. The picture has one dot for each square. `tools/art/dots.ts` takes the colours from the tiles and the props when the pictures are built, `planChart` puts them together, and `ChartView` draws them. It throws its picture away when the page closes.

The chapter card and the credits are scenes of their own, `ChapterScene` and `CreditsScene`. The field sleeps while one of them is on, and its script goes on afterwards.

`PageBoard` draws them all. It keeps the parts that show the same as before.

## Boxes in front of the game

Two things need more than the game can draw: text to copy, and a report with fields to write in. They are ordinary parts of the page, made by `makeBox` in `src/platform/box.ts`. As long as a box is open, it keeps every key and click to itself. The game only hears when a key is let go, or it would think that the one that opened the box is still held down. The other way round, a tap that began before the box was there does nothing in it, or the finger that opened the box could close it.

`ReportBox` knows two ways: it sends a report to [the service](bug-reports.md), or opens GitHub's form with everything filled in. `reportFacts` in `presenters/report.ts` says what goes along. This is the only thing the game ever sends anywhere, and only when somebody presses the button.

## Endings

An ending is a flag, like everything else that has happened. After the credits the script takes back what the last battle has changed, and keeps what has been seen. So a saved game never ends: it always stands somewhere, and the other ending can still be reached.

## Scripts

Dialogue is written as nested steps and compiled into a flat list of lines with jumps. A running script is therefore only a name and a line number. In a scene, `FieldModel` plays the steps that take time, such as `walk` and `look`, and tells the script to go on when they are over. See the [content guide](content-guide.md#scripts).

## Randomness

Every roll comes from a seed in the state. Battles, loot and encounters have separate streams, so one more step never changes the next battle. Add `?seed=7` to the address to get the same game every time.

## Content

The files in `src/content` are read, checked and joined by `tools/content` when the game is built. The browser gets finished data and never sees YAML or the checking code. In the finished game the data is in three files, for the maps, the story and the music. The page asks for them together with the program, and `BootScene` waits for them and for the pictures. While you develop, `virtual:content` hands the data over directly. `findProblems` then looks for mistakes no single file can show: doors that lead nowhere, people who cannot be reached, flags nothing sets.

## Sound

`Synth` plays songs from lists of notes. It plans them a quarter of a second ahead, so a slow frame is never heard. Browsers allow sound only after a key or a tap, and `Speakers` remembers which song to start then.
