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
   items, 
   difficulty?, 
   bag?
): Arena;
```

Puts everybody in their places.

###### Parameters

| Parameter | Type | Default value | Description |
| ------ | ------ | ------ | ------ |
| `dice` | [`Dice`](../rng/rng.md#dice) | `undefined` | - |
| `party` | readonly [`Fighter`](#fighter)[] | `undefined` | - |
| `foes` | readonly [`Fighter`](#fighter)[] | `undefined` | - |
| `items` | `Readonly`\<`Record`\<`string`, [`Item`](../items/bag.md#item)\>\> | `undefined` | - |
| `difficulty?` | `"easy"` \| `"normal"` \| `"hard"` | `'normal'` | - |
| `bag?` | [`Bag`](../items/bag.md#bag) | `{}` | What the party carries. An enemy may help itself. |

###### Returns

[`Arena`](#arena)

#### Properties

##### bag

```ts
bag: Bag = {};
```

What the party carries. An enemy may help itself.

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

What poison and fire do at the end of a round, and what grows back in spite of them.

###### Returns

`void`

##### letGo()

```ts
letGo(statuses): void;
```

Lets go of every hero who is held in one of these ways.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `statuses` | readonly ( \| `"poison"` \| `"burn"` \| `"sleep"` \| `"silence"` \| `"stun"` \| `"frozen"` \| `"weakened"` \| `"exposed"` \| `"bared"` \| `"carried"` \| `"unnamed"` \| `"shielded"` \| `"roused"`)[] |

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
| `status` | \| `"poison"` \| `"burn"` \| `"sleep"` \| `"silence"` \| `"stun"` \| `"frozen"` \| `"weakened"` \| `"exposed"` \| `"bared"` \| `"carried"` \| `"unnamed"` \| `"shielded"` \| `"roused"` |
| `left` | `number` |

###### Returns

`void`

## Interfaces

### Fighter

Someone who takes part, with everything about them that a round can change.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-armour"></a> `armour` | `readonly` | [`Plates`](battle.md#plates) \| `null` | The armour it was built with, if that comes off piece by piece, and what is left of it. |
| <a id="property-conditions"></a> `conditions` | `public` | `Partial`\<`Record`\<[`Status`](effects.md#status), `number`\>\> | - |
| <a id="property-cover"></a> `cover` | `public` | `number` | How many more blows a raised shield can take, or 0 without one. |
| <a id="property-elements"></a> `elements` | `readonly` | [`Resistance`](battle.md#resistance) | - |
| <a id="property-force"></a> `force` | `readonly` | `number` | How hard all of its blows are, as a share of what they should be. |
| <a id="property-hasrisen"></a> `hasRisen` | `public` | `boolean` | - |
| <a id="property-hasstruck"></a> `hasStruck` | `public` | `boolean` | What its gear has already done in this battle. |
| <a id="property-heat"></a> `heat` | `public` | `number` | - |
| <a id="property-heats"></a> `heats` | `readonly` | [`Heats`](battle.md#heats) \| `undefined` | How its blows grow, and for how many rounds they have. |
| <a id="property-hp"></a> `hp` | `public` | `number` | - |
| <a id="property-immune"></a> `immune` | `readonly` | readonly ( \| `"poison"` \| `"burn"` \| `"sleep"` \| `"silence"` \| `"stun"` \| `"frozen"` \| `"weakened"` \| `"exposed"` \| `"bared"` \| `"carried"` \| `"unnamed"` \| `"shielded"` \| `"roused"`)[] | - |
| <a id="property-ischilled"></a> `isChilled` | `public` | `boolean` | - |
| <a id="property-isguarding"></a> `isGuarding` | `public` | `boolean` | - |
| <a id="property-isinfront"></a> `isInFront` | `public` | `boolean` | Whether this one stands in front of the others in this round. |
| <a id="property-isscorched"></a> `isScorched` | `public` | `boolean` | Whether fire has touched this one in this round, or frost. |
| <a id="property-leasthp"></a> `leastHp` | `readonly` | `0` \| `1` | The least health that harm can leave. More than 0 when this one may not fall. |
| <a id="property-left"></a> `left` | `public` | `number` | - |
| <a id="property-lift"></a> `lift` | `public` | `number` | - |
| <a id="property-loan"></a> `loan` | `public` | [`Loan`](battle.md#loan) \| `null` | What this one has borrowed. |
| <a id="property-mp"></a> `mp` | `public` | `number` | - |
| <a id="property-outfit"></a> `outfit` | `public` | [`Outfit`](../party/hero.md#outfit) | The gear of a hero, without any temper that somebody has borrowed, and what it does. |
| <a id="property-phase"></a> `phase` | `public` | `number` | - |
| <a id="property-phases"></a> `phases` | `readonly` | [`Phases`](battle.md#phases) \| `undefined` | Its ways of fighting, if there are several, and how it stands at the moment. |
| <a id="property-plates"></a> `plates` | `public` | `number` | - |
| <a id="property-power"></a> `power` | `readonly` | [`Power`](../party/hero.md#power) | - |
| <a id="property-prepared"></a> `prepared` | `public` | `string` \| `null` | - |
| <a id="property-regrowth"></a> `regrowth` | `readonly` | `number` | The share of all health that grows back every round. |
| <a id="property-rises"></a> `rises` | `readonly` | `number` | The share of health it gets up with after it has fallen, or 0 if it stays down. |
| <a id="property-scales"></a> `scales` | `readonly` | `number` | The share of all harm that closed scales let through, or 1 without any. |
| <a id="property-shares"></a> `shares` | `readonly` | `number` | How much of all health that its enemies give each other it gets as well. |
| <a id="property-traits"></a> `traits` | `public` | [`Traits`](../forge/tempers.md#traits) | - |
| <a id="property-wassaved"></a> `wasSaved` | `public` | `boolean` | - |
| <a id="property-wear"></a> `wear` | `public` | `number` | - |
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

## Functions

### changePhase()

```ts
function changePhase(fighter, __namedParameters): void;
```

Begins the next way of fighting.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `fighter` | [`Fighter`](#fighter) |
| `__namedParameters` | [`Phases`](battle.md#phases) |

#### Returns

`void`

***

### phaseOf()

```ts
function phaseOf(__namedParameters): Phase | undefined;
```

The way of fighting that somebody has at the moment, if there are several.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `__namedParameters` | `Pick`\<[`Fighter`](#fighter), `"phases"` \| `"phase"`\> |

#### Returns

[`Phase`](battle.md#phase) \| `undefined`
