# items/use

## Functions

### canWear()

```ts
function canWear(__namedParameters, __namedParameters): boolean;
```

Whether a hero can use a piece of gear.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `__namedParameters` | [`Hero`](../party/hero.md#hero) |
| `__namedParameters` | [`Gear`](bag.md#gear) |

#### Returns

`boolean`

***

### equip()

```ts
function equip(
   content, 
   state, 
   heroIndex, 
   slot, 
   piece
): Outcome;
```

Puts on a piece from the armoury and puts the old one back. Null takes the old
one off without a new one.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `state` | [`GameState`](../state/state.md#gamestate) |
| `heroIndex` | `number` |
| `slot` | `"weapon"` \| `"armour"` \| `"shield"` \| `"charm"` |
| `piece` | `number` \| `null` |

#### Returns

[`Outcome`](../state/events.md#outcome)

***

### useItem()

```ts
function useItem(
   content, 
   state, 
   itemId, 
   target
): Outcome;
```

Uses an item outside a battle. One that would do nothing is never used up.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `state` | [`GameState`](../state/state.md#gamestate) |
| `itemId` | `string` |
| `target` | `number` |

#### Returns

[`Outcome`](../state/events.md#outcome)

***

### useSkill()

```ts
function useSkill(
   content, 
   state, 
   user, 
   skillId, 
   target
): Outcome;
```

Uses a skill outside a battle. One that would do nothing costs nothing.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `state` | [`GameState`](../state/state.md#gamestate) |
| `user` | `number` |
| `skillId` | `string` |
| `target` | `number` |

#### Returns

[`Outcome`](../state/events.md#outcome)

***

### worksIn()

```ts
function worksIn(__namedParameters, place): boolean;
```

Whether a skill or an item can do something in a battle, or outside one.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `__namedParameters` | \{ `effects`: readonly [`Effect`](../battle/effects.md#effect)[]; `target`: [`Target`](../battle/effects.md#target); \} |
| `__namedParameters.effects` | readonly [`Effect`](../battle/effects.md#effect)[] |
| `__namedParameters.target` | [`Target`](../battle/effects.md#target) |
| `place` | `"battle"` \| `"field"` |

#### Returns

`boolean`
