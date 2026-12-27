# forge/tempers

## Interfaces

### Traits

What the gear of a fighter does apart from its numbers.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-critical"></a> `critical` | `readonly` | `number` | How often a blow is a critical hit. |
| <a id="property-echo"></a> `echo` | `readonly` | `number` | How often a blow lands twice. |
| <a id="property-element"></a> `element` | `readonly` | `"fire"` \| `"frost"` \| `"storm"` \| `null` | What the weapon is made of, apart from plain steel. |
| <a id="property-endures"></a> `endures` | `readonly` | `boolean` | Whether what would be the last blow leaves one health, once in a battle. |
| <a id="property-finishes"></a> `finishes` | `readonly` | `boolean` | Whether a blow does more to somebody who is nearly beaten. |
| <a id="property-guard"></a> `guard` | `readonly` | `number` | The share of the damage that a guard lets through. |
| <a id="property-hearth"></a> `hearth` | `readonly` | `number` | The share of all health that comes back every round. |
| <a id="property-mirage"></a> `mirage` | `readonly` | `number` | How often a blow misses. |
| <a id="property-opens"></a> `opens` | `readonly` | `boolean` | Whether the first blow of a battle is always a critical hit. |
| <a id="property-pierces"></a> `pierces` | `readonly` | `boolean` | Whether every blow cuts through scales. |
| <a id="property-reaches"></a> `reaches` | `readonly` | `boolean` | Whether every blow gets to somebody in the air. |
| <a id="property-sheds"></a> `sheds` | `readonly` | `number` | How often a condition bounces off. |
| <a id="property-spring"></a> `spring` | `readonly` | `number` | The share of all magic that comes back every round. |
| <a id="property-thorns"></a> `thorns` | `readonly` | `number` | The share of every blow that hurts whoever struck it. |
| <a id="property-tide"></a> `tide` | `readonly` | `number` | The share of every blow that heals whoever struck it. |
| <a id="property-ward"></a> `ward` | `readonly` | `number` | The share of every element that gets through. |
| <a id="property-wellspring"></a> `wellspring` | `readonly` | `number` | The magic that every blow gives back to whoever struck it. |

## Type Aliases

### TemperId

```ts
type TemperId = typeof TEMPERS[number];
```

One of the tempers. A piece holds a single one.

## Variables

### CRITICAL\_CHANCE

```ts
const CRITICAL_CHANCE: number;
```

How often a hero lands a critical hit.

***

### ECHO

```ts
const ECHO: number;
```

How often a blow with an echo in the blade lands twice.

***

### GUARD

```ts
const GUARD: 0.5 = 0.5;
```

The share of the damage that a guard lets through.

***

### HEARTH

```ts
const HEARTH: 0.04 = 0.04;
```

The share of all health that a hearth in the gear gives back every round.

***

### KEEN\_CHANCE

```ts
const KEEN_CHANCE: number;
```

The same with a keen weapon.

***

### LAST\_WORD

```ts
const LAST_WORD: 1.5 = 1.5;
```

How much more a blow with the last word in the blade does.

***

### MARKED\_FROM

```ts
const MARKED_FROM: 5 = 5;
```

The level from which the smith puts a mark on a piece, which then does something of its own.

***

### MIRAGE

```ts
const MIRAGE: 0.1 = 0.1;
```

How often a blow hits nothing but the mirage that some gear throws.

***

### NEARLY\_BEATEN

```ts
const NEARLY_BEATEN: number;
```

The share of all health below which it does.

***

### NO\_TRAITS

```ts
const NO_TRAITS: Traits;
```

Creatures have no smith, and never land a critical hit.

***

### SHEDS

```ts
const SHEDS: 0.5 = 0.5;
```

How often a condition bounces off a marked shield.

***

### SPRING

```ts
const SPRING: 0.04 = 0.04;
```

The share of all magic that a marked charm gives back every round.

***

### STEADFAST\_GUARD

```ts
const STEADFAST_GUARD: 0.3 = 0.3;
```

The same in steadfast gear.

***

### TEMPERS

```ts
const TEMPERS: readonly ["keen", "ember", "frost", "storm", "ward", "steadfast", "thorn", "tide", "mirage", "wellspring", "echo", "hearth", "last"];
```

What a finished piece can be tempered with, once it is good enough.

***

### THORNS

```ts
const THORNS: 0.25 = 0.25;
```

The share of a blow that thorny gear gives back.

***

### TIDE

```ts
const TIDE: 0.125 = 0.125;
```

The share of a blow that comes back as health to a weapon with the tide in it.

***

### WARD

```ts
const WARD: 0.75 = 0.75;
```

The share of every element that warded gear lets through.

***

### WELLSPRING

```ts
const WELLSPRING: 3 = 3;
```

The magic that every blow gives back to a weapon with a wellspring in it.

## Functions

### getsUp()

```ts
function getsUp(effects, traits): boolean;
```

Whether something gets to somebody in the air. Only a blow can be too short for that.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `effects` | readonly [`Effect`](../battle/effects.md#effect)[] |
| `traits` | [`Traits`](#traits) |

#### Returns

`boolean`

***

### lentTraits()

```ts
function lentTraits(slot, temper): Traits;
```

What a temper does for somebody who has only borrowed it, without the gear.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `slot` | `"weapon"` \| `"armour"` \| `"shield"` \| `"charm"` |
| `temper` | \| `"frost"` \| `"storm"` \| `"keen"` \| `"ember"` \| `"ward"` \| `"steadfast"` \| `"thorn"` \| `"tide"` \| `"mirage"` \| `"wellspring"` \| `"echo"` \| `"hearth"` \| `"last"` |

#### Returns

[`Traits`](#traits)

***

### liftOf()

```ts
function liftOf(effect, __namedParameters): number;
```

How much a part of a skill does to keep somebody from flying: lightning counts twice, steel not at all.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `effect` | [`Effect`](../battle/effects.md#effect) |
| `__namedParameters` | [`Traits`](#traits) |

#### Returns

`number`

***

### traitsOf()

```ts
function traitsOf(items, outfit): Traits;
```

What an outfit does apart from its numbers. The same temper twice does not count twice.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `items` | `Readonly`\<`Record`\<`string`, [`Item`](../items/bag.md#item)\>\> |
| `outfit` | [`Outfit`](../party/hero.md#outfit) |

#### Returns

[`Traits`](#traits)
