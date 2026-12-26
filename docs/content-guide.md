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
| `spots` | Squares that run a script when stepped on (`touch`) or searched (`search`) |

- Squares are counted from 0, from the top left.
- An exit must not arrive on top of another exit.
- The `|2` keeps the spaces at the start of a grid.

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
| `ask`, `by`, `options` | Asks a question. Every option has a `label` and the steps that follow in `then` |
| `if`, `then`, `else` | Runs steps only when a condition holds |
| `set`, `clear` | Changes a story flag |
| `give`, `count`, `once` | Gives items. `once` sets a flag, but only if the items fitted into the bag, so nothing is ever lost |
| `warp` | Moves the party: `[map, x, y, facing]` |
| `sound` | Plays a sound from `src/content/music/sounds.yaml` |
| `wait` | Pauses for a number of milliseconds |
| `face` | Turns someone: `[id, direction]` |

## Items

Add an entry to `src/content/items.ts`. `limit` is the most the party can carry. Then run `npm run docs:build`, so that the [list of items](reference/items.md) knows it too.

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
