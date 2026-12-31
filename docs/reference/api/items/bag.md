# items/bag

## Interfaces

### Gear

Something to wear or to wield.

#### Extends

- `ItemBase`

#### Properties

| Property | Modifier | Type | Description | Inherited from |
| ------ | ------ | ------ | ------ | ------ |
| <a id="property-bonus"></a> `bonus` | `readonly` | `Partial`\<[`Power`](../party/hero.md#power)\> | - | - |
| <a id="property-description"></a> `description` | `readonly` | `string` | - | `ItemBase.description` |
| <a id="property-id"></a> `id` | `readonly` | `string` | - | `ItemBase.id` |
| <a id="property-kind"></a> `kind` | `readonly` | `"gear"` | - | - |
| <a id="property-look"></a> `look?` | `readonly` | `string` | What whoever wears it looks like on a map, if one can see it from there. | - |
| <a id="property-name"></a> `name` | `readonly` | `string` | - | `ItemBase.name` |
| <a id="property-pierces"></a> `pierces?` | `readonly` | `true` | Whether it cuts through scales, and leaves them open for the others. | - |
| <a id="property-price"></a> `price` | `readonly` | `number` \| `null` | What it costs in a shop, or null for things that are never traded. | `ItemBase.price` |
| <a id="property-reaches"></a> `reaches?` | `readonly` | `true` | Whether its blows get to somebody in the air, as arrows do. | - |
| <a id="property-slot"></a> `slot` | `readonly` | `"weapon"` \| `"armour"` \| `"shield"` \| `"charm"` | - | - |
| <a id="property-wearers"></a> `wearers` | `readonly` | readonly `string`[] \| `null` | The heroes who can use it, or null for everyone. | - |

***

### KeyItem

Something that matters to the story.

#### Extends

- `ItemBase`

#### Properties

| Property | Modifier | Type | Description | Inherited from |
| ------ | ------ | ------ | ------ | ------ |
| <a id="property-description-1"></a> `description` | `readonly` | `string` | - | `ItemBase.description` |
| <a id="property-id-1"></a> `id` | `readonly` | `string` | - | `ItemBase.id` |
| <a id="property-kind-1"></a> `kind` | `readonly` | `"key"` | - | - |
| <a id="property-limit"></a> `limit` | `readonly` | `number` | - | - |
| <a id="property-name-1"></a> `name` | `readonly` | `string` | - | `ItemBase.name` |
| <a id="property-price-1"></a> `price` | `readonly` | `number` \| `null` | What it costs in a shop, or null for things that are never traded. | `ItemBase.price` |

***

### Material

Something to work with at a forge.

#### Extends

- `ItemBase`

#### Properties

| Property | Modifier | Type | Description | Inherited from |
| ------ | ------ | ------ | ------ | ------ |
| <a id="property-description-2"></a> `description` | `readonly` | `string` | - | `ItemBase.description` |
| <a id="property-foundin"></a> `foundIn?` | `readonly` | `string` | Where it comes from, if only one place has it. | - |
| <a id="property-id-2"></a> `id` | `readonly` | `string` | - | `ItemBase.id` |
| <a id="property-kind-2"></a> `kind` | `readonly` | `"material"` | - | - |
| <a id="property-limit-1"></a> `limit` | `readonly` | `number` | - | - |
| <a id="property-name-2"></a> `name` | `readonly` | `string` | - | `ItemBase.name` |
| <a id="property-plural"></a> `plural?` | `readonly` | `string` | What several of them are called, if that is not simply its name. | - |
| <a id="property-price-2"></a> `price` | `readonly` | `number` \| `null` | What it costs in a shop, or null for things that are never traded. | `ItemBase.price` |

***

### Potion

Something to drink or to use up, in battle and outside.

#### Extends

- `ItemBase`

#### Properties

| Property | Modifier | Type | Description | Inherited from |
| ------ | ------ | ------ | ------ | ------ |
| <a id="property-description-3"></a> `description` | `readonly` | `string` | - | `ItemBase.description` |
| <a id="property-effects"></a> `effects` | `readonly` | readonly [`Effect`](../battle/effects.md#effect)[] | - | - |
| <a id="property-id-3"></a> `id` | `readonly` | `string` | - | `ItemBase.id` |
| <a id="property-kind-3"></a> `kind` | `readonly` | `"potion"` | - | - |
| <a id="property-limit-2"></a> `limit` | `readonly` | `number` | The most the party can carry. | - |
| <a id="property-name-3"></a> `name` | `readonly` | `string` | - | `ItemBase.name` |
| <a id="property-price-3"></a> `price` | `readonly` | `number` \| `null` | What it costs in a shop, or null for things that are never traded. | `ItemBase.price` |
| <a id="property-target"></a> `target` | `readonly` | `"one-ally"` \| `"all-allies"` | - | - |

## Type Aliases

### Bag

```ts
type Bag = Readonly<Record<string, number>>;
```

The items the party carries, counted by kind. Gear is kept in the armoury instead.

***

### Item

```ts
type Item = 
  | Potion
  | Material
  | KeyItem
  | Gear;
```

One kind of item.

## Functions

### addToBag()

```ts
function addToBag(
   bag, 
   item, 
   count
): Readonly<Record<string, number>> | null;
```

The bag with more of an item in it, or null when they would not all fit.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `bag` | [`Bag`](#bag) |
| `item` | [`Potion`](#potion) \| [`KeyItem`](#keyitem) \| [`Material`](#material) |
| `count` | `number` |

#### Returns

`Readonly`\<`Record`\<`string`, `number`\>\> \| `null`

***

### countOf()

```ts
function countOf(bag, itemId): number;
```

How many of an item the party carries.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `bag` | [`Bag`](#bag) |
| `itemId` | `string` |

#### Returns

`number`

***

### takeFromBag()

```ts
function takeFromBag(
   bag, 
   itemId, 
   count
): Readonly<Record<string, number>> | null;
```

The bag with fewer of an item in it, or null when there are not enough.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `bag` | [`Bag`](#bag) |
| `itemId` | `string` |
| `count` | `number` |

#### Returns

`Readonly`\<`Record`\<`string`, `number`\>\> \| `null`
