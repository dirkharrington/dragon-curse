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

### enterArena()

```ts
function enterArena(
   content, 
   state, 
   battle
): Arena;
```

Puts everyone in their places, as they were at the end of the last round.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `state` | [`GameState`](../state/state.md#gamestate) |
| `battle` | [`Battle`](battle.md#battle) \| `null` |

#### Returns

[`Arena`](arena.md#arena)

***

### fight()

```ts
function fight(
   content, 
   state, 
   orders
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

#### Returns

[`Outcome`](../state/events.md#outcome)

***

### flee()

```ts
function flee(content, state): Outcome;
```

Tries to run away. If that fails, the foes get a round to themselves.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `state` | [`GameState`](../state/state.md#gamestate) |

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

### startBattle()

```ts
function startBattle(
   content, 
   state, 
   formation
): Outcome;
```

Begins a battle. It then waits for orders.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `state` | [`GameState`](../state/state.md#gamestate) |
| `formation` | [`Formation`](battle.md#formation) |

#### Returns

[`Outcome`](../state/events.md#outcome)
