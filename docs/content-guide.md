# Content guide

Everything the player reads, meets or finds is in `src/content`. After a change, run:

```bash
npm run content:check
```

It names the file and the place of every mistake. While `npm run dev` runs, the page reloads whenever you save a content file.

## Maps

A map is one file in `src/content/maps`. The ground and the props are grids of letters.

```yaml
id: shed
name: Old Shed
music: village
ground: |2
  #####
  #___#
  ##_##
props: |2
  .....
  .o...
  .....
place:
  - { prop: chest, at: [3, 1], when: '!shed-chest' }
  - { prop: chest-open, at: [3, 1], when: shed-chest }
people:
  - { id: pip, sprite: pip, at: [2, 1], facing: down, script: pip }
exits:
  - { at: [2, 2], to: [hearthmere, 12, 9, down] }
spots:
  - { id: shed-chest, at: [3, 1], on: search, script: shed-chest, when: '!shed-chest' }
```

| Part | Meaning |
|---|---|
| `ground` | One letter for each square. The letters are in `src/content/terrains.ts`, and `#` is a wall |
| `props` | Optional, of the same size. The letters are in `src/content/props.ts`, and `.` is empty |
| `place` | Props without a letter, or ones that come and go with the story |
| `people` | Everyone to talk to. `script` runs when the player does |
| `exits` | Doors. `to` is the map, the square and the direction to face |
| `spots` | Squares that run a script when stepped on (`touch`) or searched (`search`). `size: [4, 3]` makes one spot of something that is four squares wide and three high |
| `zones` | Optional. Which wild creatures live on which ground, such as `earth: old-barrow` |
| `travel` | Optional. `ship` turns things round: the sea is open, and the land is not. The exits are the landing stages |
| `weather` | Optional. `snow` or `ash` falls on the map. It stands still when somebody has asked for less movement |
| `later` | Optional. Other music once something has happened: `{ music: silence, when: king-cursed }`. The last one that holds is played |

- Squares are counted from 0, from the top left.
- An exit must not arrive on top of another exit.
- The `|2` keeps the spaces at the start of a grid.
- Props with `hangs` in `src/content/props.ts`, such as banners, belong on a wall. All others need ground below them. Those that float, such as lily pads, belong on water.
- **Ice is slippery** (`slippery` in `src/content/terrains.ts`). Whoever steps onto it slides on until something is in the way or the ice ends. No creatures live on it. The content check works out every square on which somebody can come to a stop, and complains if one of them has no way out.
- A path that leads back to itself is a spot with `on: touch` whose script ends in a `warp`. `paths-stones` shows how.

## Conditions

`when` and `if` take a story flag, or a list that must all hold. `shed-chest` means that the flag is set, and `'!shed-chest'` that it is not. Quote the second form, because `!` means something else in YAML.

## Scripts

A script is a list of steps in `src/content/scripts`. Plain text is narration, and `Name: words` is speech. The name has to be in `src/content/characters.ts`. `{hero}` becomes the name of the hero.

```yaml
shed-chest:
  - sound: chest
  - { give: minor-potion, once: shed-chest }
  - Pip: "That was mine, {hero}."
  - ask: Give it back?
    options:
      - label: Of course
        then:
          - Pip: "Keep it. I was only testing you."
      - label: Finders keepers
        then:
          - Pip: "Knights don't say that."
```

| Step | What it does |
|---|---|
| `ask`, `by`, `options` | Asks a question. Every option has a `label` and the steps that follow in `then`. With `when` it is only offered while a condition holds. At least one has to do without, or nobody could answer |
| `if`, `then`, `else` | Runs steps only when a condition holds |
| `set`, `clear` | Changes a story flag |
| `give`, `count`, `once` | Gives items. `once` sets a flag, but only if the items fitted into the bag, so nothing is ever lost |
| `take`, `count`, `then`, `else` | Takes items out of the bag, and runs `then`. Runs `else` if there are too few |
| `warp` | Moves the party: `[map, x, y, facing]` |
| `sound` | Plays a sound from `src/content/music/sounds.yaml` |
| `wait` | Pauses for a number of milliseconds |
| `face` | Turns someone: `[id, direction]` |
| `gold` | Gives gold |
| `learn` | Gives everybody experience, as after a battle |
| `pay`, `then`, `else` | Takes gold, and runs `then`. Runs `else` if there is too little |
| `rest: everyone` | Gives back all health and magic |
| `shrine: here` | The party wakes up here after a defeat |
| `travel: open` | Opens the list of shrines. The script ends there if the party leaves. The places are in `src/content/travel.ts`, and every map with a shrine needs one |
| `shop`, `forge: open` | Opens a shop or a forge. The script goes on when the player leaves it |
| `join` | Somebody joins the party for good, on Rowan's level. Their `joinsAt` in `src/content/heroes.ts` is the lowest level they come with |
| `reforge` | Turns one piece of gear into another: `[from, to]`. It keeps its level and its temper, wherever it is |
| `battle`, `background` | Starts a battle against a list of enemies. The script goes on after a victory, and stops after a defeat |
| `rounds` | Belongs to `battle`. It ends after so many rounds, nobody can fall, and the script goes on |
| `helper` | Belongs to `battle`. An enemy that cannot be aimed at takes a side: `{ enemy: aurelis, side: party, every: 3 }`. The other side is `foes`. `nears` is said a round before |
| `music` | In a `battle`, the song for this fight alone |
| `then`, `else` | In a `battle`, the ways on after a victory and after anything else. Such a fight costs nothing: everybody begins it rested, and afterwards the bag, the gold and all health are as they were |
| `more` | Belongs to a `battle` with `then` and `else`. Further groups of enemies, each of which comes when the one before is beaten |
| `share` | Belongs to the same. How much of themselves all enemies bring along: `{ health: 0.1, blows: 0.46 }` |
| `spell`, `notes`, `hints` | Has a word put together from its letters. Every letter needs a sound in `notes`, and may only stand in the word once. Every mistake shows the next of the `hints`, so the last one should say it all. The script goes on when the word is right |
| `credits: roll` | Shows the credits. What they say is in `src/content/credits.ts` |
| `chapter` | Begins a chapter and shows its card. Its name is in `src/content/chapters.ts` |

These make a scene:

| Step | What it does |
|---|---|
| `walk` | Sends someone along: `[id, up, right 4]`. The script waits until they are there |
| `look` | Moves the view away from the hero, such as `up 2`, by 19 squares at most. `hero` brings it back, and so does the end of the script |
| `music` | Outside a battle: plays another song, or `none`. It lasts until the script ends or the map changes |
| `shake`, `flash` | Shakes or lights up the screen for a number of milliseconds. Neither happens with gentle effects |

### Levers, mirrors and other things that open a way

Each of them is a spot to search that sets or clears a flag of its own. Everything it changes asks for that flag in `when`: the picture of the lever, the picture of the door, and the spot in the doorway that blocks the way. `mirror-one` in `qasr.yaml` and the map `qasr-upper` show how. If a door depends on several flags, it needs one shut door for every way in which they can fail, because a list in `when` always means "all of these". The robot finds out by itself which lever it needs.

**The first option of every question has to lead on.** The robot that [plays the game](testing.md#the-robot) always takes it.

### Words that are handed over

In the Spire a word is an item of the bag, `word-bridge`, and a card on a stand is a spot. `spire-words.yaml` shows how they work:

- Every stand has a flag of its own, such as `read-gap`. As long as it is not set, the stand asks for a word. Each word has an option with `when: has-bridge`, so nobody is offered what they do not have. The right one is the first.
- With the flag, the stand offers to give the word back. A gap that somebody may stand behind needs a stand on **both** sides, or they could not get their word back.
- The drawer at the entrance of every floor, and the stairs up, return whatever lies about anywhere.
- Steps that many stands share are written once, with a YAML name (`&gap-back`), and used again with `*gap-back`.

`tests/content/spire.test.ts` tries every order in which words can be handed over and taken back, and fails if one of them locks somebody in. For a new puzzle of this kind, describe its maps and its deeds as a `Ground` for `explore` in `tests/helpers/explore.ts`, as `forge.test.ts` does.

### An ending that can be seen again

Whoever has seen the credits stands before the last door once more. So every flag that `summit.yaml` sets on the way there has to be cleared at the end of `after-work`, apart from those that say what has been seen. `tests/content/finale.test.ts` compares the flags before and after.

`src/content/endings.ts` lists the endings: the flag that says it has been `seen`, the one that holds `now`, during the day after, and the clue that the journal gives until then.

## Items and gear

Add an entry to `src/content/items.ts`. Potions have `effects`, and `limit` is the most the party can carry. Gear has a `slot`, a `bonus` and `wearers`, where `null` means everyone. A weapon that `reaches` hits enemies in the air, and one that `pierces` opens scales. With `look`, whoever wears it has another sprite on the maps. Then run `npm run docs:build`, so that the [list of items](reference/items.md) knows it too.

To sell something, add it to the `stock` of a shop in `src/content/shops.ts`.

A test fails when something can neither be bought, found nor won. A material for a later chapter needs `foundIn`, such as `foundIn: 'Thornwood'`. The forge then tells players where to look for it.

## The forge

`src/content/forge.ts` says what each level costs and which tempers there are. **Materials** are items of the kind `material`. A temper with a `recipe` stays hidden until that story flag is set.

What a temper does is a rule, so it is in `src/core/forge/tempers.ts`.

## Quests and secrets

Both are lists for the journal, in `src/content/quests.ts` and `src/content/secrets.ts`. They change nothing in the game: progress follows from the story flags that scripts set anyway.

```ts
{
  id: 'hinges',
  name: 'Hinges for Tilda',
  from: 'Tilda',
  notes: [
    ...at(
      VALE,
      from('hinges-asked', 'The door of the mill squeaks. Two pieces of iron scrap and an anvil would help.'),
      from('hinges-made', 'The hinges are ready. Take them to Tilda.'),
      from('hinges-hung', 'The door of the mill is as quiet as the cellar.'),
    ),
  ],
  done: flags('hinges-hung'),
}
```

- `done` is the condition for the last line of all. A quest needs one, or it could never be crossed out.
- `at` says in which region the notes send somebody, for the [map](#regions-for-the-map). If a quest leads on to somewhere else, give it another `at`.
- A quest appears with its first note. The last note that holds is shown, so write them in the order of the story.
- A secret has a `place`, which is always shown, a flag that says it was `found`, and `clues` that work like notes. Begin with a `rumour`, which needs no flag.
- Every text has to fit into three lines. A test checks this for every page.

## Awards

`src/content/awards.ts` holds the forty, in the order of the Journal. Each has a `name`, a `task` for before and an `about` for after. If the name would give something away, a `hint` stands there instead until it is won.

What proves it is one of four:

| Written with | Proven by |
|---|---|
| `flags` | Story flags that all have to be set |
| `chapter` | The chapter being over |
| `count` | Something that a game counts, such as secrets, creatures, places or steps. What can be counted is in `src/core/awards/awards.ts` |
| `feat` | Somebody seeing it happen, because no game remembers it. What can be seen is in `src/core/awards/feats.ts` |

- `isGrand` gives an award the whole screen, and the game stops for it. Keep it for the ends of long ways: a test holds the list of those that have it.
- Prefer the first three. A saved game proves them years later, but a feat only counts from the version on that knows it.
- Every award needs a picture in `tools/art/awardArt.ts`. Most show something that stands or lives in the world already. Until it is won, only its shape is seen, so look at that as well: gaps in it say more than colours.
- Every award needs two tests in `tests/content/awards.test.ts`: one that wins it with real commands, and one that just misses it. The test counts them.
- It must be possible to win it after the story as well. `tests/content/playthrough/latecomer.test.ts` starts from the last save of the story and wins everything that is left.
- Never change an `id`. [Browsers keep them](save-format.md#awards).

## Regions, for the map

`src/content/regions.ts` says to which part of the world every map belongs. The build stops if one is missing. A region has three lists:

| List | What belongs there |
|---|---|
| `places` | What the page **Map** lists, in the order of the story |
| `inside` | Houses. They are doors on the map of their town, with a mark for whatever is behind. Another side of a place in the list goes here as well, and has the same name |
| `secret` | Places that one only gets to by finding a secret. The map names neither them nor the way there |

Shrines, inns, anvils and shops are marked by themselves, because their scripts say what they do. So are ways that run through a script with a `warp`, unless it holds a `battle` or `credits`. `UNMAPPED` lists the places that have no map, each with a line that says why.

`tests/content/playthrough/map.test.ts` plays both routes and looks at the map after every step from one place to another. It fails if a secret is given away, or if a place never shows up.

## An enemy, step by step

1. **Draw it** in `tools/art/enemies.ts`, under the id it will have.
2. **Describe it** in `src/content/enemies.ts`:

   ```ts
   {
     ...COMMON,
     id: 'sporecap',
     name: 'Sporecap',
     about: 'A mushroom that decided to stand up for itself.',
     hp: 21,
     attack: 18,
     defence: 8,
     agility: 3,
     elements: { fire: 1.5 },
     immune: ['poison'],
     xp: 11,
     gold: 7,
     drop: { itemId: 'antidote', chance: 1 / 6 },
     moves: [
       { skillId: ATTACK, weight: 2 },
       { skillId: 'spores', weight: 2 },
     ],
   }
   ```

3. **Give it a home** in `src/content/zones.ts`. A group with twice the `weight` turns up twice as often.
4. **Check that it is fair** with `npm run balance`, then run `npm run docs:build`.

| Part | Meaning |
|---|---|
| `elements` | 1.5 is weak, 0.5 resists |
| `moves` | What it does, more often the higher the `weight` |
| `every` | Uses the move in every so many rounds, whatever its weight |
| `below` | Only uses the move when it has less than this share of its health |

These belong to the enemy itself, and suit a boss:

| Part | Meaning |
|---|---|
| `regrowth` | The share of its health that it gets back in every round, unless fire has touched it |
| `plates` | Armour that comes off. `count` plates, each of which takes `blows` blows and `blocks` a share of the damage. `hastens` says how much of a further turn every lost plate brings. Each stage needs a picture of its own: `ironmaw` for the full number, then `ironmaw-3` down to `ironmaw-0` |
| `riddles` | Questions in the middle of the fight, `every` so many rounds. Each has a `question`, three `answers`, and the place of the one that is `right`, counted from 0. What the enemy `says` and `gives` itself after a right and a wrong answer stands beside the list. Let the world teach every answer before the fight, and put the right one in a different place each time |
| `phases` | States that take turns, such as a lamp that is lit and dark. Each has its own `moves`, its own picture behind the battle, and how much `steel` and `magic` get through. `nears` is said a round before. A phase with `high` puts the enemy in the air, where only magic and weapons with `reaches` get to it. `high` is how many such blows bring it down early. It needs a picture of its own, such as `cindermaw-high`. A phase with `until: 'fire'` does not end by itself, but when fire touches the enemy. In one with `feeds`, harm of that kind heals it |
| `scales` | The share of all harm that they let through. A blow with gear that `pierces` opens them for everyone, until the end of the next round |
| `mirrors` | It does what the last hero in the row did: strikes, uses the same kind of skill, heals itself or defends. Every other move only comes with `every`. With `'strongest'` it copies whoever did the most harm in this round |
| `thief` | Takes one order away from everybody, `every` so many rounds, for as many as it `lasts`: attack, skills, items or guard. Each of the `words` says what is heard a round before (`nears`) and when it `goes`. `returns` is said when it comes back |
| `lesson` | Makes the battle a lesson: on which `level` it is taken, what is in the `bag`, and the `rounds`. Each has the one order that is `due` (attack, skills, items, guard or flee), what the teacher `says`, `how` to do it in plain words, and the move of the enemy. Nobody can fall, and afterwards everything is as it was. A lesson that teaches how to flee ends with that. `dummy` shows how |
| `rises` | It gets up again once, with this `share` of its health. `says` is the line for that |
| `shares` | The share of all healing among the heroes that it gets as well |
| `heats` | Its blows grow by `by` with every round, up to `most` times, until frost cools it. `grows` and `cools` are the lines for that |
| `drawnAs` | The enemy whose pictures it has, if there are none of its own |
| `yields` | What stands there after the fight, for somebody who gives up and does not die |

The journal lists every creature. An enemy that nobody can beat yet needs `isListed: false`, or the list could never be completed.

New moves go into `src/content/skills.ts`. A move that hurts a lot needs a warning: give it a `windUp` that names the real blow as `next`. The content check insists on one for every boss, and forbids freezing somebody without one, because frost takes three turns.

A battle has room for two words about what is wrong with a hero, such as "Poisoned Asleep". A test fails when the enemies of one group can cause more than that.

A boss also needs a trial in `tools/play/trials.ts`, with the level and gear a player should have by then, and with everything that has to make a difference: `without` lists upgrades, or an element that nobody uses, and `avoid` a kind of blow that nobody strikes. A zone needs one, too.

### A boss once more

`src/content/secondEdition.ts` holds a stronger form of every boss, made for level 60. Each consists of four parts:

1. An enemy with the id of the old one and `-again`, with `drawnAs` and one trick that the first form does not have. `about` is what stands next to its picture, in red.
2. Its name in `PLATES` in `src/content/props.ts`. The two pictures of its page are made from the picture of the enemy, and its line in the Journal follows by itself (`src/content/rematches.ts`).
3. Its place in `src/content/maps/second-edition.yaml`, its script in `scripts/second-edition.yaml`, and its turn on the last page.
4. Its trial in `tools/play/trials.ts`, with `rematch(…)`. It has the targets of the hardest fight. Whatever its trick asks for has to make a difference there.

## Skills for heroes

Add the skill to `src/content/skills.ts`, and the level it is learned at to `src/content/heroes.ts`.

What a skill causes stands in one line above the battle. `says` therefore has to be short enough for the longest name of an enemy. A test checks this.

## Music

Songs are in `src/content/music/songs.yaml`. Notes are written as `pitch:length`, with the length in eighths, `-` for a rest, and `|` between bars.

```yaml
lullaby:
  tempo: 80
  loop: true
  chords: C G
  voices:
    - { wave: soft, volume: 0.4, notes: 'E4:4 G4:4 | D4:6 -:2' }
    - { wave: triangle, volume: 0.3, octave: 2, pattern: '0:4 2:4' }
```

A `pattern` is repeated for every chord: `0`, `1` and `2` are its notes, and `3` is the first one an octave higher.

Short effects are in `sounds.yaml`, in the same notation. `audio.test.ts` measures how loud everything is, the way radio stations do, and fails if a song or a sound sticks out. It says how loud it is, and changing `volume` in all voices alike puts it right: 6 decibels are twice the number.
