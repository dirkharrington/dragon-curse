# battle/fight

## Variables

### DEFEAT\_COST

```ts
const DEFEAT_COST: 0.25 = 0.25;
```

The share of the gold that a defeat costs.

## Functions

### answer()

```ts
function answer(
   content, 
   state, 
   option
): Outcome;
```

Answers the riddle that somebody asked. Ignores answers that do not exist.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `state` | [`GameState`](../state/state.md#gamestate) |
| `option` | `number` |

#### Returns

[`Outcome`](../state/events.md#outcome)

***

### dueIn()

```ts
function dueIn(content, battle): LessonRound | undefined;
```

What the next round is about, if the battle is a lesson.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | `Pick`\<[`Content`](../state/state.md#content), `"enemies"`\> |
| `battle` | [`Battle`](battle.md#battle) |

#### Returns

[`LessonRound`](battle.md#lessonround) \| `undefined`

***

### enterArena()

```ts
function enterArena(
   content, 
   state, 
   battle, 
   difficulty?
): Arena;
```

Puts everyone in their places, as they were at the end of the last round.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `state` | [`GameState`](../state/state.md#gamestate) |
| `battle` | [`Battle`](battle.md#battle) \| `null` |
| `difficulty?` | `"easy"` \| `"normal"` \| `"hard"` |

#### Returns

[`Arena`](arena.md#arena)

***

### fight()

```ts
function fight(
   content, 
   state, 
   orders, 
   difficulty?
): Outcome;
```

Plays a round with one order for each hero. Orders for heroes who have fallen
are ignored. If any other order is impossible, nothing happens at all.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `state` | [`GameState`](../state/state.md#gamestate) |
| `orders` | readonly [`Order`](battle.md#order)[] |
| `difficulty?` | `"easy"` \| `"normal"` \| `"hard"` |

#### Returns

[`Outcome`](../state/events.md#outcome)

***

### flee()

```ts
function flee(
   content, 
   state, 
   difficulty?
): Outcome;
```

Tries to run away. If that fails, the foes get a round to themselves.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `state` | [`GameState`](../state/state.md#gamestate) |
| `difficulty?` | `"easy"` \| `"normal"` \| `"hard"` |

#### Returns

[`Outcome`](../state/events.md#outcome)

***

### foeNames()

```ts
function foeNames(content, foes): readonly string[];
```

The names of the foes, with a letter for each when there are several of a kind.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `foes` | readonly `string`[] |

#### Returns

readonly `string`[]

***

### isPossible()

```ts
function isPossible(
   content, 
   state, 
   battle, 
   heroIndex, 
   order
): boolean;
```

Whether a hero may be given an order, apart from surprises during the round.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `state` | [`GameState`](../state/state.md#gamestate) |
| `battle` | [`Battle`](battle.md#battle) |
| `heroIndex` | `number` |
| `order` | [`Order`](battle.md#order) |

#### Returns

`boolean`

***

### leaveArena()

```ts
function leaveArena(party, arena): readonly Hero[];
```

The heroes with the health and magic they left the arena with.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `party` | readonly [`Hero`](../party/hero.md#hero)[] |
| `arena` | [`Arena`](arena.md#arena) |

#### Returns

readonly [`Hero`](../party/hero.md#hero)[]

***

### lessonFor()

```ts
function lessonFor(__namedParameters, battle): Lesson | undefined;
```

What can be learned in a battle, if it is a lesson.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `__namedParameters` | `Pick`\<[`Content`](../state/state.md#content), `"enemies"`\> |
| `battle` | `Pick`\<[`Battle`](battle.md#battle), `"foes"`\> \| `null` |

#### Returns

[`Lesson`](battle.md#lesson) \| `undefined`

***

### outfitIn()

```ts
function outfitIn(
   battle, 
   __namedParameters, 
   index
): Outfit;
```

The gear of a hero as it is in a battle, where somebody may have borrowed a temper of it.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `battle` | [`Battle`](battle.md#battle) \| `null` |
| `__namedParameters` | [`Hero`](../party/hero.md#hero) |
| `index` | `number` |

#### Returns

[`Outfit`](../party/hero.md#outfit)

***

### sleeps()

```ts
function sleeps(conditions): boolean;
```

Whether somebody with these conditions loses the next turn.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `conditions` | [`Conditions`](battle.md#conditions) |

#### Returns

`boolean`

***

### startBattle()

```ts
function startBattle(
   content, 
   state, 
   plan
): Outcome;
```

Begins a battle. It then waits for orders.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `state` | [`GameState`](../state/state.md#gamestate) |
| `plan` | [`Formation`](battle.md#formation) |

#### Returns

[`Outcome`](../state/events.md#outcome)
