# Changelog

Milestones are listed newest first.

## Version 1.8: something to show for it

- **Forty awards**, for the story, for what you find, for skill, and for nonsense. Every one has a picture, and a few of them say no more than a hint. [How it works](docs/player-guide.md#awards).
- **They belong to you and not to a saved game.** A new game takes none of them away, and an exported save brings them along to another device.
- **What you have done already counts.** Your older saves are looked through when the game opens. Nine awards are for things that no save remembers, so those count from now on.
- **Winning one is an event.** Most drop in at the top as a dark shape, burst into colour with a ring, sparks and a fanfare, and leave again while you walk on. Twelve are worth stopping for, such as the end of a chapter: they fill the whole screen until you go on. An older save that has earned many of them gets a shower of pictures. [How it works](docs/player-guide.md#when-you-win-one).
- With gentle effects, or if your device asks for less motion, the shows stand still. No show ever makes the whole screen flash.
- **Awards**, a new tab of the Journal, says what each is for, and how far you are. The title screen says how many you have.
- They make nobody stronger, none of them asks for Hard, and none can be missed for good.
- **Fixed:** In browsers with the engine of Safari, the screen could stay as it was just before the end of a movement, until something else moved.
- **Fixed:** Two secrets in the glacier could be missed for good if you finished the story without them. The wall there goes on answering after the end.

## Version 1.7: once more, harder

- **Every boss again, in a stronger form.** After an ending, a book stands open next to the last shrine. In it are thirteen fights for level 60, and each boss has learned something new. What it is stands next to the picture, in red.
- **These fights cost nothing.** Everybody begins them rested. Whether you win or lose, your bag, your gold and your health are as they were before, and you keep the experience of a victory.
- **The last page** has all thirteen on it, one after the other, without a rest. It opens when you have beaten each of them once.
- **Rematches**, a new tab of the Journal, says whom you have beaten there. Whoever has got through the last page finds something to wear for each of the four. It makes nobody stronger, but everybody can see it. [How it works](docs/player-guide.md#every-boss-again).
- If a page has more tabs than there is room for, arrows lead to the others.
- **Fixed:** Everybody Up, the skill that Osric learns at level 52, took his magic and woke nobody. It wakes everybody who has fallen now.

## Version 1.6: under your thumbs

- **Touch buttons**, a new page under Settings on devices with a touch screen. The buttons can be larger or smaller, swap sides, let the picture shine through, lie over the picture while the device is held sideways, and be dragged to wherever your thumbs are. Whoever changes nothing sees no difference. [How it works](docs/player-guide.md#your-own-touch-buttons).
- **More than one key of your own.** After you have chosen a new key, the game asks whether the old ones should go on working. Up to four keys can do the same.
- **A key for the map:** M, or Select on a gamepad. The same key closes it again.
- **Every button of a gamepad** can be changed now, those for walking as well. The shoulder buttons move large text, which was not possible with a gamepad before.
- Keys that were chosen in an older version stay as they are.
- **More room for what comes next.** The story lies in files of its own, and the program is half as large. Of the things that stand about, only those of the part of the world you are in take up memory, and creatures only during their battle. [How it works](docs/performance.md).

## Version 1.5: where am I?

- **Map**, a new line in the menu. It shows the place you are in as a small picture that fills in as you walk, with shrines, inns, anvils, shops and the ways out. A list beside it says the same in words, and in which direction everything lies. [How it works](docs/player-guide.md#the-map).
- A door gets its name once you have been through it. Until then it says "Not on the map yet".
- **Everywhere**, the second tab, lists the parts of the world you have been to, with the quests that wait there and a map of every place.
- The map never shows a way to a secret, and never says that one is missing.
- Every older saved game still opens. Its maps are empty at first, and fill in as you walk.
- All lines of the menu, and all keys on the page Keys, are in sight at once.

## Version 1.4: learn it, then speed it up

- **The first fight is a lesson.** In the smithy stands a dummy made of sacks and pot lids. Brannoc works it with a rope and explains how to fight, one order at a time. Nobody can lose it. Whoever says "I know how to fight" goes straight on and gets the same for it. The dummy stays there for practice, in old saved games as well.
- **Same again**, a new order at the top. Everybody does what they did in the last round.
- **Battle speed**, a new setting. Until now it followed the text speed, and it begins with whatever you had. While you hold OK, a battle goes by quicker still.
- While you aim, you see what the Journal already knows about a creature's weaknesses.
- **Report a problem**, a new line under Settings. The game fills in what is needed, and a saved game can go along. [How it works](docs/reporting-mistakes.md).
- On some phones, the box for copying a saved game closed again as soon as the finger that had opened it was lifted. It stays open now, and a click in it no longer presses what is behind it.
- [What comes next](docs/roadmap.md) is written down.

## Version 1.3: faster and lighter

Nothing looks different, and no rule has changed. [How it works, with all numbers](docs/performance.md).

- **Less work.** The game draws a new picture only if something on it has changed, instead of 60 times a second. While nothing moves, it draws nothing at all.
- **Less memory.** Pictures take 14.5 MB on the graphics card instead of 26. What is seen behind a battle is unpacked shortly before the battle.
- **A quicker start.** The title screen comes after two thirds of the time. The program is a tenth smaller, and the browser can read the story faster.
- If a phone takes the graphics memory away, the picture comes back.
- Every check together takes half the time or less, here and on GitHub. Nothing is checked less.
- New tests make sure that no picture is left out that would have been different, and that the game does not get heavier again.

## Version 1.2: your own keys

- **Keys**, a new page under Settings. Every key can be changed, the arrows, Enter and Escape as well, and so can OK and Menu on a gamepad. [How it works](docs/player-guide.md#your-own-keys).
- Nobody can lock themselves out. A line always keeps a key, the title screen tells which keys you have chosen, and a mouse or a finger can always bring the usual ones back.
- Keys are called what your keyboard writes on them, so that a French one says Z where an American one says W.
- The right stick of a gamepad walks as well as the left one. One hand is enough, whichever it is.

## Version 1.1: Easy, Normal and Hard

- **Difficulty**, a new setting. On Easy the blows and spells of enemies do 20% less harm, on Hard 10% more. It can be changed at any time outside battles, works with every saved game, and pays the same on every level. It starts at Normal, which is the game as it was.
- Every boss and every group of wild creatures is now fought on all three levels, and whole games are played on them, too. [How they compare](docs/reference/balance.md#easy-and-hard).
- The settings have one line more than fit, so the list moves with the cursor.
- The robot no longer gives up when it wants to train at a place it cannot walk back to. It trains where it is.

## Version 1.0: a last look at everything

- The whole story was read once more, from the first morning to the last. Eleven places said something twice in different ways, such as how long ago something was, or who had written it. Now everybody agrees.
- Weapons that burn sound like fire, as the spells do.
- All songs and sounds were measured. Five quiet songs are a little louder, and so are the sounds that got lost in a battle: being hurt, flames, a creature that falls. A test keeps it that way.
- Two games were played for forty minutes each, with travels, battles and menus, to see whether the game gets slower or bigger. It does not.
- [How to report a mistake](docs/reporting-mistakes.md) is written down.
- Two more pictures are compared after every change: four heroes on their way, and in a battle.

## Milestone 8, first half: lighter, and easier to read

- **Large text**, a new setting. Everything that is said, and whatever the cursor is on, also stands in large letters below the picture. It works on computers and on phones, upright and sideways.
- The game is a quarter of the size: 1.5 MB instead of 6. Every pixel is the same as before. On a phone the first visit takes less than half of the time.
- The page says that it is loading. If something does not arrive, or takes very long, it says so and offers to try again. Before, the screen stayed empty for ever.
- On the narrowest phones the arrow to the right no longer touches the menu button.
- On an iPhone, the sound comes back after a telephone call.
- Every version is also played in Firefox and in the engine of Safari before it goes online.
- All rights are reserved now, and the licence of Phaser comes with the game.

## Milestone 7, afterwards: all seven chapters weighed together

- Whole games were played 24 times over once more, from the first chapter to the last secret. Nobody loses more than three times in a chapter, and nothing had to be changed.
- A second look at the new screens found a few things:
  - What an enemy has taken no longer stands below it once it is beaten.
  - The title screen reads out how many endings have been seen, and a battle reads out which order is about to go.
  - When you aim at somebody who has borrowed a temper, its name begins with a capital letter, as everywhere else.
  - Two things that are wrong with a hero are written with a comma between them, as with enemies. If there is no room for all of them, a number says how many are left, and choosing the hero lists them. Before, they were written across the magic. "Silenced" is "Silent" now, because it is shorter.
  - The settings say that gentle effects keep ash from falling, too.
- Seven new tests for the rules of chapter 7. Mistakes planted in those rules went unnoticed before.
- The robot plays the same games in two thirds of the time. When there is nobody it wants to go to, it no longer tries every lever in the world.

## Milestone 7, second half: the last secrets

- The last Lost Ember can be found, and Fenn has a fourth reward. What the twenty of them do then is not in here.
- Four new places that nobody has to visit, one of them with a puzzle of its own. A test tries every order, and nobody can lock themselves in.
- Two bosses that nobody has to beat, so thirteen in all. The second one is the hardest fight in the game, and is meant for level 60.
- Dawnbrand can be mended for a fourth time.
- Three new wild creatures, nine new pieces of gear, one side quest and four secrets, so eighteen and fifty in all. That is all of them.
- Both endings go a little differently for those who have found the very last one.
- Five new songs.
- The table of bosses in the docs has a target of its own for the hardest fight: 45 to 65% of the time, with the best gear there is.
- Whoever keeps the letters to himself on the roof really doesn't know the name afterwards. Before, he said it too late, and then nobody remembered it.
- A victory that brings no gold no longer says so.

## Milestone 7, first half: chapter 7, What Was the Question

- **The story has an end.** A moor lies behind the crater, and in the middle of it stands the Spire, with five floors and a roof. Seven new places, and three more for the day after.
- Things that have lost their words. You find words, hand them over, and take them back again. Nobody can lock themselves in.
- Two endings. Which one you see depends on what you have found, and somebody says so before the last door. Afterwards you stand before that door again, with everything you have, so the other ending can be seen as well.
- A day to walk through after each of them. About twenty-five people have different words for it.
- Captain Morrow, the tenth boss. He does whatever the last of you has just done.
- Vezarin, the eleventh boss, in two forms. He takes your orders away, one word at a time, and he is not always alone.
- Two new screens: one to spell something, and the credits. The Journal has a page for the endings, and the title screen changes a little after one of them.
- The highest level is 60 instead of 50, and there are two more skills for everybody, at about level 46 and 52.
- Eight new wild creatures, ten new pieces of gear, and the hidden temper Last Word.
- One side quest and six secrets, so seventeen and forty-six in all.
- Eight new songs.
- Saves from chapter 6 find the way to the moor.

## Milestone 6, afterwards: all six chapters weighed together

- Whole games were played 24 times over, to see where parties fail. Mother Bramble beat 19 of them at the first try, because nobody could pay for what they needed by then. The creatures of the forest, the coast and the glacier now leave more gold.
- Sorrel gives away potions a second time, before the last stretch. She doesn't know that she has done it before.
- Two Frost Lanterns together beat as many parties as the boss of their chapter. They now strike everybody at once less often.
- The table of whole games in the docs shows twelve games on each route instead of three, and how far they are apart.
- Checking the game takes less time: whole games are played three times as fast, move for move the same.
- A second look at the new screens found a few things:
  - The wings of a dragon in the air no longer end behind the message, and it does not stay up there once it is beaten.
  - Two states of an enemy are written with a comma between them, "In the air, Scales open".
  - "All attack" is grey when nobody can reach the first enemy, even if somebody else stands behind it.
  - Whoever falls while frozen turns grey at once.
  - The settings and the player guide say that gentle effects keep snow and ash from falling, too.

## Milestone 6, second half: chapter 6, The Wrong Note

- The way over the pass is open: snow turns into ash, and behind the last camp stands Ashen Peak, with three floors of halls that the dragonkeepers built into it. Nine new places, one of which is not on any map.
- Doors that listen. You strike bells to open them, by ear, by colour or by name.
- Wheels that turn off rivers of lava.
- Cindermaw, the ninth boss, and the one that all of this began with. It fights on the ground and in the air, and only Dawnbrand gets through its scales.
- Dawnbrand is mended for the third time.
- Six new wild creatures, ten new pieces of gear, and the hidden temper Hearth.
- Two side quests and five secrets, so sixteen and forty in all.
- Four new songs.
- The Silver Bell cannot be sold any more. Somebody may still ask for it.
- Saves from chapter 5 cross the pass.

## Milestone 6, first half: chapter 5, Where Fire Sleeps

- The ice in the north has broken, and the Homeward sails: a sea of ice floes, the small town of Frostgate, a snowfield, and a glacier with three floors behind it. Fourteen new places, and it snows in some of them.
- Ice that you slide on until something stops you. There is a way out of every corner.
- Braziers that melt doors.
- Isvarra, the eighth boss. She freezes heroes, and somebody has to thaw them.
- Tamsin tells the rest.
- Ice that never melts, for the king.
- Two more skills for everybody, at about level 34 and 39.
- Six new wild creatures, ten new pieces of gear, a potion for large wounds, a Hot Stone against frost, and the hidden temper Echo.
- Fenn has a third reward, for fifteen Lost Embers.
- Two side quests and five secrets, so fourteen and thirty-five in all.
- Three new songs.
- Saves from chapter 4 sail north.

## Milestone 5, second half: chapter 4, The Sea of Glass

- The south gate of Dunmarrow opens: a desert to get lost in, a camp under nine palms, a sea of glass, and the Sunken Temple of Qasr below it. Eight new places.
- A wind that somebody has to call by its name.
- Mirrors that lead the sunlight down into the temple, and doors that open where it falls.
- The Sphinx, the seventh boss. She asks riddles in the middle of the fight, and it matters what you answer.
- Dawnbrand is mended for the second time.
- Sunsteel, the material for +5. There is enough for four pieces, so you have to choose.
- Tamsin tells what she has been keeping to herself.
- Six new wild creatures, eleven new pieces of gear, and the hidden temper Mirage.
- Fenn has a second reward, for ten Lost Embers.
- Two side quests and five secrets, so twelve and thirty in all.
- Three new songs.
- Changed: all four chapters were weighed again as a whole. There is more to earn in the mines, new gear costs less there and in the desert, fewer creatures wait in the sand, and Ironmaw has a little less health.
- Fixed: the thorns on the road to the coast could be walked around, and Mother Bramble with them.
- Saves from chapter 3 and from the mines go on into the desert.
- Changed: whoever takes aim now also reads what is wrong with the enemy, and the arrow above it is larger.
- Changed: before the last step at the forge, you can read what the mark will do.
- Fixed: with four heroes, the word for what is wrong with an enemy was hidden behind the party.
- Fixed: with four heroes, the numbers of a blow that hits everybody ran into each other.

## Milestone 5, first half: chapter 4, The City That Counts

- The gate of Dunmarrow opens: a white city in the desert where everybody has a number instead of a name, and the mines below it. Twelve new places.
- Tamsin, who makes lamps, joins for good. She has six skills, and is the first to use lightning. Now the party is complete.
- Carts that cross the dark, and levers that decide where they go.
- Ironmaw, the sixth boss. Its armour comes off plate by plate, and every plate makes it faster.
- Travel from any shrine to any other that you have passed, as soon as Tamsin has joined.
- Gear at +5 bears Rowan's mark, and can do something new. The material for it lies in the desert, which is not open yet.
- One more skill each for Rowan, Wren and Osric.
- Six new wild creatures, twelve new pieces of gear, a stronger potion, and the hidden temper Wellspring.
- Two side quests and five secrets, so ten and twenty-five in all.
- Three new songs.
- Changed: with four heroes, a shop shows in a small table what a piece would do for each of them.
- Saves from chapter 3 go on through the gate.

## Milestone 4, second half: chapter 3

- The dark lighthouse: the Grey Coast, the harbour of Saltwick, the lighthouse with its keeper's rooms, and the Grey Sound with two islands. Sixteen new places.
- Osric, a healer, joins for good. He has a staff, six skills, and can wake whoever has fallen.
- The Drowned Keeper, the fourth boss. Every three rounds the light changes, and with it what can hurt him.
- A lamp that opens some ways through the tower and shuts others.
- A ship. Sail her from Saltwick to the islands, and to the gate of Dunmarrow in the south.
- A secret boss, who only wakes in the dark.
- Six new wild creatures, eight new pieces of gear, and the hidden temper Tide.
- Three side quests and seven secrets, so eight and twenty in all.
- Four new songs.
- Saves from chapter 2 go on to the coast.
- Changed: a hero who deals less harm is now called "Weaker", because "Weakened" did not always fit next to a second word.

Version 0.5.1 fixes what the review of the screens found:

- Whoever sits behind a desk can be spoken to across it.
- Numbers in a battle stand in the row of the hero they are about, and can be read on pale creatures too.
- Companions no longer stay behind when a lost battle ends at a shrine on the same map.
- The shop shows everything a piece is good for, so wisdom as well as attack for a staff.
- People who listen to the game hear how the whole party is at the start of every round.
- Shelter can be renewed before it ends. Shelter and Stand Fast say exactly what they do.
- A battle says so when thorns or the tide in a blade were at work.
- The quest "Three Empty Lines" always says who is still missing.

## Milestone 4, first half: chapter 2

- The forest that forgets: Thornwood, the village of Thornhollow, the shifting paths and the Hollow Oak. Twelve new places.
- Wren, a ranger, joins for good. She has a bow, five skills and gear of her own, and walks behind Rowan.
- You give orders to every hero. **All attack** sends everyone at the first enemy still standing.
- Mother Bramble, the third boss, who grows back unless she is burned.
- Six new wild creatures, seven new pieces of gear, and salts that wake whoever has fallen.
- Two skills for Rowan, Stand Fast and Quench, and the hidden temper Thorn.
- Two side quests and seven secrets. Fenn pays for the first five Lost Embers.
- Materials for upgrades to +4.
- A shrine at the edge of the forest.
- Four new songs.
- Saves from chapter 1 go on into the forest.

## Between milestones: online and offline

- The game can be played at a public address, on GitHub Pages. Every tested change goes there by itself.
- After the first visit it opens without a connection.
- It can be put on a home screen, with the head of Cindermaw as its picture.

## Milestone 3: chapter 1 complete

- The story of chapter 1 to its end: the road to the capital, the dragon, the king's curse, and the broken sword that turns out to have a name.
- Twelve new places, from Aldermere Vale to the lowest floor of the Undercroft, with eight new wild creatures.
- Sir Halvard, the second boss, whose shield has to be broken.
- A forge: gear can be upgraded from +0 to +5 and tempered from +3 on. Materials come from creatures, chests and a scrap crate.
- Six tempers, one of them hidden, and Dawnbrand, the sword that grows with the story.
- A journal with quests, creatures and secrets. Three side quests, and four more secrets.
- A new skill for Rowan, and new weapons, armour, shields and charms.
- Scenes in which people walk, the view moves and the screen shakes, unless gentle effects are chosen.
- Four new songs, and sounds for hammer, roar, stone and shattering steel.
- Saves of milestone 2 can be played on.
- Fixed: the arrow at the end of a long list covered the number beside it.

## Milestone 2: battle and growth

- Battles in turns, with skills, elements, five statuses, critical hits, defending and fleeing.
- Six wild creatures, and Gnawbrand, the first boss.
- The mill, its cellars and the Old Barrow below them, with chests and a second Lost Ember.
- Levels, four skills for Rowan, and weapons, armour, shields and charms to put on.
- Potions and cures, two shops, a bed at the inn, and shrines to wake up at after a defeat.
- Three save slots and an autosave, with export and import as text.
- A menu with items, equipment, skills, saving and settings. New settings for how often battles come and for gentle effects.
- Music for the cellars, battles, the boss and victory.

## Milestone 1: foundations and first look

- Title screen, settings and pause menu.
- Hearthmere: the village, the smithy, the inn and a cottage, with six villagers to talk to.
- The King's Blade to pick up, a chest, and the first hidden Lost Ember.
- Keyboard, gamepad and touch controls.
- Music for the title and the village, and nine sound effects.
- Text for screen readers, and a calm mode for people who ask their device for less motion.
