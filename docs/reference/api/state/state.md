# state/state

## Interfaces

### Content

Everything that was written in advance: maps, scripts, items and so on.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-enemies"></a> `enemies` | `readonly` | `Readonly`\<`Record`\<`string`, [`Enemy`](../battle/battle.md#enemy)\>\> | - |
| <a id="property-forge"></a> `forge` | `readonly` | [`ForgeBook`](../forge/forge.md#forgebook) | - |
| <a id="property-heroes"></a> `heroes` | `readonly` | `Readonly`\<`Record`\<`string`, [`HeroPlan`](../party/hero.md#heroplan)\>\> | - |
| <a id="property-items"></a> `items` | `readonly` | `Readonly`\<`Record`\<`string`, [`Item`](../items/bag.md#item)\>\> | - |
| <a id="property-maps"></a> `maps` | `readonly` | `Readonly`\<`Record`\<`string`, [`WorldMap`](../world/map.md#worldmap)\>\> | - |
| <a id="property-opening"></a> `opening` | `readonly` | `string` | The script that opens a new game. |
| <a id="property-props"></a> `props` | `readonly` | `Readonly`\<`Record`\<`string`, [`Prop`](../world/map.md#prop)\>\> | - |
| <a id="property-regions"></a> `regions` | `readonly` | readonly [`Region`](../world/chart.md#region)[] | All parts of the world, in the order of the story. |
| <a id="property-scripts"></a> `scripts` | `readonly` | `Readonly`\<`Record`\<`string`, [`Script`](../script/instructions.md#script)\>\> | - |
| <a id="property-shops"></a> `shops` | `readonly` | `Readonly`\<`Record`\<`string`, [`Shop`](../shop/shop.md#shop)\>\> | - |
| <a id="property-skills"></a> `skills` | `readonly` | `Readonly`\<`Record`\<`string`, [`Skill`](../battle/effects.md#skill)\>\> | - |
| <a id="property-start"></a> `start` | `readonly` | [`Position`](../world/map.md#position) | - |
| <a id="property-startingparty"></a> `startingParty` | `readonly` | readonly `string`[] | The heroes who are there from the start. |
| <a id="property-terrains"></a> `terrains` | `readonly` | `Readonly`\<`Record`\<`string`, [`Terrain`](../world/map.md#terrain)\>\> | - |
| <a id="property-travel"></a> `travel` | `readonly` | readonly [`TravelPlace`](../world/travel.md#travelplace)[] | The shrines that lead to each other, in the order of the story. |
| <a id="property-unmapped"></a> `unmapped` | `readonly` | `Readonly`\<`Record`\<`string`, `string`\>\> | What to say about places that nobody can draw a map of, by the ID of the map. |
| <a id="property-zones"></a> `zones` | `readonly` | `Readonly`\<`Record`\<`string`, [`Zone`](../battle/battle.md#zone)\>\> | - |

***

### GameState

Everything that changes while playing. Plain data, so that it can be saved.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-armoury"></a> `armoury` | `readonly` | readonly [`GearPiece`](../party/hero.md#gearpiece)[] | Gear that nobody wears. |
| <a id="property-bag"></a> `bag` | `readonly` | [`Bag`](../items/bag.md#bag) | - |
| <a id="property-battle"></a> `battle` | `readonly` | [`Battle`](../battle/battle.md#battle) \| `null` | The battle that is being fought, if any. Everything else waits until it ends. |
| <a id="property-beaten"></a> `beaten` | `readonly` | `Readonly`\<`Record`\<`string`, `number`\>\> | How many of each enemy have been beaten. |
| <a id="property-chapter"></a> `chapter` | `readonly` | `number` | - |
| <a id="property-flags"></a> `flags` | `readonly` | [`Flags`](conditions.md#flags) | - |
| <a id="property-gold"></a> `gold` | `readonly` | `number` | - |
| <a id="property-journey"></a> `journey` | `readonly` | `number` | Which game this is: 1 for the first one, and one more for every one that carries on with its heroes. |
| <a id="property-party"></a> `party` | `readonly` | readonly [`Hero`](../party/hero.md#hero)[] | Up to four heroes. The first one leads. |
| <a id="property-position"></a> `position` | `readonly` | [`Position`](../world/map.md#position) | - |
| <a id="property-repellent"></a> `repellent` | `readonly` | `number` | Steps for which wild creatures keep away. |
| <a id="property-rng"></a> `rng` | `readonly` | [`RngState`](../rng/rng.md#rngstate) | - |
| <a id="property-script"></a> `script` | `readonly` | [`ScriptRun`](../script/instructions.md#scriptrun) \| `null` | The script that is running, if any. Walking waits until it ends. |
| <a id="property-seen"></a> `seen` | `readonly` | [`Seen`](../world/sight.md#seen) | What the party has seen of every place it has been to. |
| <a id="property-shrine"></a> `shrine` | `readonly` | [`Position`](../world/map.md#position) | Where the party wakes up after a defeat. |
| <a id="property-steps"></a> `steps` | `readonly` | `number` | - |
| <a id="property-untilbattle"></a> `untilBattle` | `readonly` | `number` \| `null` | Steps until wild creatures attack, or null when that is still to be rolled. |

## Variables

### MOST\_GOLD

```ts
const MOST_GOLD: 999999 = 999_999;
```

The most gold the party can carry.

## Functions

### everybody()

```ts
function everybody(__namedParameters): readonly Hero[];
```

The whole party, also while only one of them takes a lesson.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `__namedParameters` | [`GameState`](#gamestate) |

#### Returns

readonly [`Hero`](../party/hero.md#hero)[]

***

### isFree()

```ts
function isFree(__namedParameters): boolean;
```

Whether nothing is going on, so that the party may walk, use things or save.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `__namedParameters` | [`GameState`](#gamestate) |

#### Returns

`boolean`

***

### leaderOf()

```ts
function leaderOf(__namedParameters): Hero;
```

The hero who walks in front.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `__namedParameters` | [`GameState`](#gamestate) |

#### Returns

[`Hero`](../party/hero.md#hero)

***

### newGame()

```ts
function newGame(content, seed): GameState;
```

The state at the start of a new game.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](#content) |
| `seed` | `number` |

#### Returns

[`GameState`](#gamestate)
