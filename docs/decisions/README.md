# Decisions

Each entry says what was decided, why, and what it costs.

## Rules are separate from drawing

**Decided:** `core` is a function from a state and a command to a new state and events.
**Why:** Rules can be tested in milliseconds, a robot can play the whole game without graphics, and any bug can be repeated from its seed.
**Cost:** A presenter has to turn events back into time and movement.

## Phaser 4 for drawing

**Decided:** Phaser 4.3 draws maps, sprites and text. Its keyboard, gamepad and sound parts are switched off.
**Why:** Maps, sprites and cameras are solved problems. Input and sound are small enough to own, and owning them lets one test cover every device.
**Cost:** Phaser is most of the download, about 410 KB compressed.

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

## The rules are broken on purpose

**Decided:** After every push, Stryker puts more than 3,000 small faults into `core`, one at a time, and at least 85% of them have to make a test fail.
**Why:** With 100% coverage, a line can still be run by a test that checks nothing about it.
**Cost:** Half an hour of computing for each push, and two more packages. Both depend on a library with a known weakness against hostile patterns, which only matters for programs that read patterns from strangers. The game itself contains none of it.

## A robot decides whether a fight is fair

**Decided:** Every boss has a target, such as being won 60% to 85% of the time with the right gear. Tests fight it 1,000 times and fail if it misses.
**Why:** Numbers that feel right to whoever wrote them are usually wrong, and a change to one sword can spoil a boss three chapters later.
**Cost:** The robot has no fun. Whether a fight is a good one still has to be played by people.

## The difficulty is a setting

**Decided:** Easy and Hard change one number: how much harm the blows and spells of enemies do. It is a setting that can be changed at any time. It pays the same on every level, and is not saved with the game. It travels with the orders in a battle, so that the rules still need nothing but the state and a command.
**Why:** Whoever is stuck at a boss should not have to begin again, and nobody should have to play on Hard to see everything. Health stays as it is, because longer fights are not better ones. With one number, the same tests can say for all three levels whether every fight is fair.
**Cost:** A saved game does not say on which level it was played, so a report of a mistake has to. Nobody gets anything for playing on Hard but the fight.

## Every boss once more, and it costs nothing

**Decided:** After an ending, every boss can be fought again in a stronger form. Everybody begins these fights rested, and afterwards everything is as it was, whether they are won, lost or left. What is won with them makes nobody stronger.
**Why:** They are the hardest fights there are, and a prepared party loses every second one. If each try cost nine Great Potions, people would earn gold instead of trying something else. And if the prize were strong, whoever cannot win would miss something they need.
**Cost:** Nothing can be won there but experience, a mark in the Journal and something to look at.

## A stronger boss gets something new, and not only more health

**Decided:** Each of them has one trick that it did not have before, and it stands next to the picture. A test takes away what the trick asks for, and fails if that makes no difference.
**Why:** More health only makes a fight longer.
**Cost:** Ten new rules in the battle, each with tests and with a robot that has to know it.

## The journal is worked out, not kept

**Decided:** Quests and secrets are lists of texts with conditions. No progress is stored for them.
**Why:** The story flags already say what has happened. A second record could contradict them, and every new quest would change the save format.
**Cost:** A quest can only say what a flag knows, so some flags exist just for the journal.

## Keys go by their place

**Decided:** The game keeps the place of a key and not its letter. It shows what the player's keyboard writes there, as far as the browser can tell.
**Why:** Keys that lie well together do so on every keyboard, whatever is written on them. A letter would also change with the language, or with Shift.
**Cost:** The name of a key has to be found out, and only some browsers tell it before the key is pressed.

## Two keys swap instead of leaving nothing

**Decided:** Every action keeps at least one key, and every key does one thing. Whoever chooses the last key of something else is asked, and then the two swap.
**Why:** Every key can be changed, even Enter. Without this rule, two careless choices could lock somebody out of the page that would repair it.
**Cost:** The game has to ask now and then. Up to four keys can do the same, so after every new one it also asks what becomes of the old ones.

## The touch buttons move in two groups

**Decided:** The arrows move together, and so do the two round buttons. A group that is dropped on the other goes back to where it was.
**Why:** A thumb slides across the arrows without looking. With gaps between them, that would no longer work. And a button that is hidden behind another cannot be repaired with a finger.
**Cost:** Nobody can put the OK button alone somewhere.

## An upgrade never fails

**Decided:** The forge shows the exact result before it takes anything, and always delivers it.
**Why:** Losing materials to bad luck makes people save and load, which is no fun and no challenge.
**Cost:** Getting stronger has to be limited by materials instead. Each chapter brings the ones for the next level.

## You command everyone, every round

**Decided:** Each hero waits for an order in every round. There are no companions who act by themselves.
**Why:** What a party does together is the best part of a hard fight, and a companion who wastes the last potion is the worst.
**Cost:** Easy fights take more presses. "All attack" is there for those, and groups of creatures are fewer and stronger.

## What can be worked out is not saved

**Decided:** Whether the lamp is lit in the Drowned Keeper's battle follows from the number of the round. Whether the party is on its ship follows from the map it is on: the sea is a map of its own, where water is open and land is not.
**Why:** What is worked out cannot contradict the rest of a save. Two new ideas needed no new save format, and saves from chapter 1 go on as they are.
**Cost:** A light that changes at another moment than every few rounds would need a new rule.

## Saves carry a version and a checksum

**Decided:** A save says which format it has and whether it is whole. Old formats are upgraded step by step.
**Why:** The game will keep changing while people play it. Nobody should lose hours to an update, or see a crash because of half a file.
**Cost:** Every change to the state needs a step that upgrades old saves. [How](../save-format.md#changing-the-format).

## A version is kept whole or not at all

**Decided:** The game on the device is one complete version, checked file by file. It answers first, even with a connection, and a new version shows at the next visit.
**Why:** Pictures and the lists that describe them must fit together. While a site is being updated, a browser can get old and new files at once. It also makes the game open at once on a slow connection.
**Cost:** After an update, the first visit still shows the old version. Every update downloads all files again, about 1.4 MB.

## The maps say which pictures belong together

**Decided:** Things that only stand in one part of the world share a sheet, and the build finds out which those are from the maps and the list of regions. A door waits for that sheet if it is not ready when the screen is dark.
**Why:** One sheet for everything took 10.6 MB of memory and would have grown with every chapter. Now a new chapter costs nothing while you are somewhere else. A list kept by hand would be wrong after the next map.
**Cost:** Drawing the pictures needs the maps now, and every screen that shows a thing has to ask for its picture first. A browser test fails if one forgets to.

## A picture is only drawn if it has changed

**Decided:** The game compares everything on the screen with the last picture and leaves out those that would look the same. Phaser itself would draw 60 a second, whether anything moves or not.
**Why:** In a game with menus and talks, most pictures are the same as the one before. Leaving them out saves a phone most of its work. Because the comparison looks at the things themselves, no screen has to report anything.
**Cost:** Whoever uses a new kind of thing from Phaser has to teach `Changes` about it. Until then it is drawn in every frame, which is slow but right. [How it works](../performance.md#draw-only-what-changes).

## Phaser is built from its sources

**Decided:** The game takes Phaser's own entry without physics, and leaves out its sound, instead of using the finished package.
**Why:** The program is a tenth smaller, starts sooner and takes less memory.
**Cost:** The finished package is what most people use, so a new version of Phaser may need a second look. `smallPhaser.test.ts` fails if Phaser asks about a part that has no answer yet. To go back, remove the plugin from `vite.config.ts`.

## The first fight teaches, and can be skipped

**Decided:** How to fight is explained in a battle that is part of the story, one order at a time. Whoever knows it already says so, and gets the same experience and the same potion.
**Why:** People remember what they have done, not what they have read. Nobody should have to choose between learning something and getting something.
**Cost:** The rules need a kind of battle in which only one order works, and the robot has to know it. Changing the orders in battle means changing the lesson.

## Reports go through a small service

**Decided:** The game sends a report to a service on Cloudflare, which writes the issue. Without the service, or if it fails, the game opens GitHub's form with everything filled in.
**Why:** Writing an issue needs a key, and whatever is in a web page can be read by everybody. This way players need no account, and the key can only write issues in this one repository.
**Cost:** One more thing to look after, on an account of its own. [How it is set up](../bug-reports.md).

## The map shows looks, not ways

**Decided:** The map is a small picture of what has been on the screen. It does not say which squares can be walked on, never marks a way to a secret, and does not count what is missing.
**Why:** Fifty secrets live from somebody noticing that a wall looks newer than its neighbour. A map that knows the way would find them all.
**Cost:** Somebody may look for a way where there is none. Every new place has to be put into a region, or on the list of secret places, and the build stops until that is done.

## What was seen is kept in blocks

**Decided:** Two by two squares are seen together or not at all.
**Why:** Square by square, a finished game would be twice as long, too long for a report with a saved game. In blocks it grows by a third.
**Cost:** At the edge of the screen, up to one row of squares stays dark a step longer than it has to.

## Awards belong to the player, and change nothing

**Decided:** Awards are kept beside the saves, not in them. They give nothing, none asks for Hard, and all of them can still be won after the story. What a saved game proves counts by itself.
**Why:** Whoever begins again should not lose anything, and whoever has played for ten hours should not begin at nothing. An award that made somebody stronger, or that could be missed, would turn a joke into a duty.
**Cost:** Nine of the forty leave no trace in a game, so they only count from the version on that brought them. An ID can never change, and a version with more things to do needs awards of its own, or a full page would no longer be full.

## Few awards stop the game

**Decided:** Twelve of the forty fill the screen and wait for OK. The others burst in at the top while the hero walks on.
**Why:** A reward that comes in quietly is no reward. One that stops the game every time is an interruption, and the twelve would mean no more than the rest.
**Cost:** There are two shows instead of one. They share a timetable and everything that is drawn, so that they stay alike.

## TypeScript 6, not 7

**Decided:** TypeScript stays at 6.0.
**Why:** The lint tools do not support 7 yet.
**Cost:** Checking types is slower than it could be. Look at this again when `typescript-eslint` supports 7.
