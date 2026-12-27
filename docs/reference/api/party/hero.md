# party/hero

## Interfaces

### GearPiece

One piece of gear. Two swords of the same kind are two pieces.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-itemid"></a> `itemId` | `readonly` | `string` | - |
| <a id="property-level"></a> `level` | `readonly` | `number` | How often it was improved at a forge. |
| <a id="property-temper"></a> `temper` | `readonly` | \| `"frost"` \| `"storm"` \| `"keen"` \| `"ember"` \| `"ward"` \| `"steadfast"` \| `"thorn"` \| `"tide"` \| `"mirage"` \| `"wellspring"` \| `"echo"` \| `"hearth"` \| `"last"` \| `null` | - |

***

### Hero

A hero in the party. Everything else follows from the experience and the gear.

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-gear"></a> `gear` | `readonly` | [`Outfit`](#outfit) |
| <a id="property-hp"></a> `hp` | `readonly` | `number` |
| <a id="property-id"></a> `id` | `readonly` | `string` |
| <a id="property-mp"></a> `mp` | `readonly` | `number` |
| <a id="property-xp"></a> `xp` | `readonly` | `number` |

***

### HeroContent

The written content that heroes depend on.

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-heroes"></a> `heroes` | `readonly` | `Readonly`\<`Record`\<`string`, [`HeroPlan`](#heroplan)\>\> |
| <a id="property-items"></a> `items` | `readonly` | `Readonly`\<`Record`\<`string`, [`Item`](../items/bag.md#item)\>\> |

***

### HeroPlan

How a hero starts and grows. Written in advance.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-base"></a> `base` | `readonly` | [`Stats`](#stats) | The stats on level 1. |
| <a id="property-gear-1"></a> `gear` | `readonly` | `Partial`\<`Record`\<[`GearSlot`](#gearslot), `string`\>\> | - |
| <a id="property-growth"></a> `growth` | `readonly` | [`Stats`](#stats) | What every level adds. Fractions add up over several levels. |
| <a id="property-id-1"></a> `id` | `readonly` | `string` | - |
| <a id="property-joinsat"></a> `joinsAt?` | `readonly` | `number` | The least level somebody has who joins later. |
| <a id="property-name"></a> `name` | `readonly` | `string` | - |
| <a id="property-skills"></a> `skills` | `readonly` | readonly `object`[] | - |
| <a id="property-sprite"></a> `sprite` | `readonly` | `string` | - |

***

### LevelGain

What a hero gained by reaching another level.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-level-1"></a> `level` | `readonly` | `number` | - |
| <a id="property-skillids"></a> `skillIds` | `readonly` | readonly `string`[] | - |
| <a id="property-stats"></a> `stats` | `readonly` | [`Stats`](#stats) | How much more of everything the hero has now. |

***

### Power

What counts in a battle, with gear included.

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-agility"></a> `agility` | `readonly` | `number` |
| <a id="property-attack"></a> `attack` | `readonly` | `number` |
| <a id="property-defence"></a> `defence` | `readonly` | `number` |
| <a id="property-maxhp"></a> `maxHp` | `readonly` | `number` |
| <a id="property-maxmp"></a> `maxMp` | `readonly` | `number` |
| <a id="property-wisdom"></a> `wisdom` | `readonly` | `number` |

***

### Stats

What someone is born with and grows by.

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-agility-1"></a> `agility` | `readonly` | `number` |
| <a id="property-hp-1"></a> `hp` | `readonly` | `number` |
| <a id="property-mp-1"></a> `mp` | `readonly` | `number` |
| <a id="property-strength"></a> `strength` | `readonly` | `number` |
| <a id="property-toughness"></a> `toughness` | `readonly` | `number` |
| <a id="property-wisdom-1"></a> `wisdom` | `readonly` | `number` |

## Type Aliases

### GearSlot

```ts
type GearSlot = typeof GEAR_SLOTS[number];
```

One of the places for gear.

***

### Outfit

```ts
type Outfit = Readonly<Record<GearSlot, GearPiece | null>>;
```

What everyone wears.

## Variables

### GEAR\_SLOTS

```ts
const GEAR_SLOTS: readonly ["weapon", "armour", "shield", "charm"];
```

The places on the body where gear goes.

***

### MAX\_LEVEL

```ts
const MAX_LEVEL: 60 = 60;
```

The highest level there is.

## Functions

### bonusOf()

```ts
function bonusOf(items, piece): Partial<Power>;
```

What a piece adds to the stats, with everything that was done to it at the forge.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `items` | `Readonly`\<`Record`\<`string`, [`Item`](../items/bag.md#item)\>\> |
| `piece` | [`GearPiece`](#gearpiece) |

#### Returns

`Partial`\<[`Power`](#power)\>

***

### gainXp()

```ts
function gainXp(
   content, 
   hero, 
   xp
): object;
```

A hero with more experience, and what each new level brought.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`HeroContent`](#herocontent) |
| `hero` | [`Hero`](#hero) |
| `xp` | `number` |

#### Returns

`object`

| Name | Type |
| ------ | ------ |
| `gains` | readonly [`LevelGain`](#levelgain)[] |
| `hero` | [`Hero`](#hero) |

***

### gearOf()

```ts
function gearOf(items, __namedParameters): Gear;
```

The entry of a piece of gear.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `items` | `Readonly`\<`Record`\<`string`, [`Item`](../items/bag.md#item)\>\> |
| `__namedParameters` | [`GearPiece`](#gearpiece) |

#### Returns

[`Gear`](../items/bag.md#gear)

***

### joining()

```ts
function joining(
   content, 
   heroId, 
   leader
): Hero;
```

Somebody who joins the party, with as much experience as whoever leads it.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`HeroContent`](#herocontent) |
| `heroId` | `string` |
| `leader` | [`Hero`](#hero) |

#### Returns

[`Hero`](#hero)

***

### levelAt()

```ts
function levelAt(xp): number;
```

The level that goes with an amount of experience.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `xp` | `number` |

#### Returns

`number`

***

### newHero()

```ts
function newHero(content, heroId): Hero;
```

A hero on level 1 in the gear they own.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`HeroContent`](#herocontent) |
| `heroId` | `string` |

#### Returns

[`Hero`](#hero)

***

### newPiece()

```ts
function newPiece(itemId): GearPiece;
```

A piece as it comes from the shop.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `itemId` | `string` |

#### Returns

[`GearPiece`](#gearpiece)

***

### powerOf()

```ts
function powerOf(content, __namedParameters): Power;
```

What a hero brings to a battle right now. Battles ask many times, and it seldom changes.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`HeroContent`](#herocontent) |
| `__namedParameters` | [`Hero`](#hero) |

#### Returns

[`Power`](#power)

***

### powerWith()

```ts
function powerWith(
   content, 
   heroId, 
   xp, 
   outfit
): Power;
```

What a hero brings to a battle on a level in an outfit.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`HeroContent`](#herocontent) |
| `heroId` | `string` |
| `xp` | `number` |
| `outfit` | [`Outfit`](#outfit) |

#### Returns

[`Power`](#power)

***

### rested()

```ts
function rested(content, hero): Hero;
```

A hero with all health and magic back.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`HeroContent`](#herocontent) |
| `hero` | [`Hero`](#hero) |

#### Returns

[`Hero`](#hero)

***

### skillsOf()

```ts
function skillsOf(content, __namedParameters): readonly string[];
```

The skills a hero has learned, in the order they were learned.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`HeroContent`](#herocontent) |
| `__namedParameters` | [`Hero`](#hero) |

#### Returns

readonly `string`[]

***

### statsAt()

```ts
function statsAt(__namedParameters, level): Stats;
```

The stats of a hero on a level, without gear.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `__namedParameters` | [`HeroPlan`](#heroplan) |
| `level` | `number` |

#### Returns

[`Stats`](#stats)

***

### xpForLevel()

```ts
function xpForLevel(level): number;
```

All the experience it takes to reach a level.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `level` | `number` |

#### Returns

`number`
