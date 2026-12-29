# battle/difficulty

## Type Aliases

### Difficulty

```ts
type Difficulty = typeof DIFFICULTIES[number];
```

One of the levels.

## Variables

### DIFFICULTIES

```ts
const DIFFICULTIES: readonly ["easy", "normal", "hard"];
```

How hard the battles are, from the easiest to the hardest.

***

### HARM

```ts
const HARM: Readonly<Record<Difficulty, number>>;
```

The share of the usual harm that the blows and spells of enemies do. Nothing else depends on
the level, so a victory is worth the same on each of them.
