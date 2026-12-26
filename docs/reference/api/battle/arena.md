# battle/arena

## Classes

### Arena

Where effects happen. Holds the fighters while one command is carried out,
changes them, and writes down everything it does.

#### Constructors

##### Constructor

```ts
new Arena(
   dice, 
   party, 
   foes, 
   leastHp?
): Arena;
```

###### Parameters

| Parameter | Type | Default value | Description |
| ------ | ------ | ------ | ------ |
| `dice` | [`Dice`](../rng/rng.md#dice) | `undefined` | - |
| `party` | readonly [`Fighter`](#fighter)[] | `undefined` | - |
| `foes` | readonly [`Fighter`](#fighter)[] | `undefined` | - |
| `leastHp?` | `number` | `0` | The least health a blow can leave. More than 0 when nobody may fall. |

###### Returns

[`Arena`](#arena)

#### Properties

##### dice

```ts
readonly dice: Dice;
```

##### events

```ts
readonly events: BattleEvent[] = [];
```

##### foes

```ts
readonly foes: readonly Fighter[];
```

##### party

```ts
readonly party: readonly Fighter[];
```

#### Accessors

##### isOver

###### Get Signature

```ts
get isOver(): boolean;
```

Whether one side has nobody left.

###### Returns

`boolean`

#### Methods

##### endRound()

```ts
endRound(): void;
```

What poison and fire do at the end of a round.

###### Returns

`void`

##### living()

```ts
living(side): readonly Fighter[];
```

Everyone on a side who still stands.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `side` | `"party"` \| `"foes"` |

###### Returns

readonly [`Fighter`](#fighter)[]

##### use()

```ts
use(
   user, 
   effects, 
   targets
): boolean;
```

Lets a skill or an item work on its targets. Returns whether it did anything at
all. One without effects is only something to see.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `user` | [`Fighter`](#fighter) |
| `effects` | readonly [`Effect`](effects.md#effect)[] |
| `targets` | readonly [`Fighter`](#fighter)[] |

###### Returns

`boolean`

##### wearOff()

```ts
wearOff(
   fighter, 
   status, 
   left
): void;
```

Takes a round off a status, and ends it when none are left.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `fighter` | [`Fighter`](#fighter) |
| `status` | `"poison"` \| `"burn"` \| `"sleep"` \| `"silence"` \| `"stun"` |
| `left` | `number` |

###### Returns

`void`

## Interfaces

### Fighter

Someone who takes part, with everything about them that a round can change.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-conditions"></a> `conditions` | `public` | `Partial`\<`Record`\<[`Status`](effects.md#status), `number`\>\> | - |
| <a id="property-cover"></a> `cover` | `public` | `number` | How many more blows a raised shield can take, or 0 without one. |
| <a id="property-elements"></a> `elements` | `readonly` | [`Resistance`](battle.md#resistance) | - |
| <a id="property-hp"></a> `hp` | `public` | `number` | - |
| <a id="property-immune"></a> `immune` | `readonly` | readonly (`"poison"` \| `"burn"` \| `"sleep"` \| `"silence"` \| `"stun"`)[] | - |
| <a id="property-isguarding"></a> `isGuarding` | `public` | `boolean` | - |
| <a id="property-mp"></a> `mp` | `public` | `number` | - |
| <a id="property-power"></a> `power` | `readonly` | [`Power`](../party/hero.md#power) | - |
| <a id="property-prepared"></a> `prepared` | `public` | `string` \| `null` | - |
| <a id="property-traits"></a> `traits` | `readonly` | [`Traits`](../forge/tempers.md#traits) | - |
| <a id="property-who"></a> `who` | `readonly` | [`Who`](battle.md#who) | - |

## Variables

### COVER

```ts
const COVER: 0.2 = 0.2;
```

The share of the damage that gets past a raised shield.

***

### SPREAD

```ts
const SPREAD: 0.125 = 0.125;
```

Damage lies this far above or below its middle.
