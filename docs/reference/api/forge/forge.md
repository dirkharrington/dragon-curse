# forge/forge

## Interfaces

### ForgeBook

What can be done at a forge.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-marks"></a> `marks` | `readonly` | `Readonly`\<`Record`\<[`GearSlot`](../party/hero.md#gearslot), [`Mark`](#mark)\>\> | What a piece does once it cannot get any better, by the place where it is worn. |
| <a id="property-tempers"></a> `tempers` | `readonly` | readonly [`TemperPlan`](#temperplan)[] | - |
| <a id="property-upgrades"></a> `upgrades` | `readonly` | readonly [`Price`](#price)[] | What every level costs, from +1. |

***

### Mark

What the mark of the smith on a finished piece does.

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-description"></a> `description` | `readonly` | `string` |
| <a id="property-name"></a> `name` | `readonly` | `string` |

***

### Price

What some work at the forge costs.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-gold"></a> `gold` | `readonly` | `number` | - |
| <a id="property-materials"></a> `materials` | `readonly` | `Readonly`\<`Record`\<`string`, `number`\>\> | How many of each material, by item. |

***

### TemperPlan

One way to temper a piece.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-description-1"></a> `description` | `readonly` | `string` | - |
| <a id="property-id"></a> `id` | `readonly` | \| `"frost"` \| `"storm"` \| `"keen"` \| `"ember"` \| `"ward"` \| `"steadfast"` \| `"thorn"` \| `"tide"` \| `"mirage"` \| `"wellspring"` \| `"echo"` \| `"hearth"` \| `"last"` | - |
| <a id="property-name-1"></a> `name` | `readonly` | `string` | - |
| <a id="property-price"></a> `price` | `readonly` | [`Price`](#price) | - |
| <a id="property-recipe"></a> `recipe` | `readonly` | `string` \| `null` | The story flag that comes with the recipe, or null when every smith knows it. |
| <a id="property-slots"></a> `slots` | `readonly` | readonly (`"weapon"` \| `"armour"` \| `"shield"` \| `"charm"`)[] | What can be tempered like this. |

## Type Aliases

### GearPlace

```ts
type GearPlace = 
  | {
  hero: number;
  slot: GearSlot;
}
  | {
  piece: number;
};
```

Where a piece of gear is: on a hero, or in the armoury.

## Variables

### TEMPER\_FROM

```ts
const TEMPER_FROM: 3 = 3;
```

The level from which a piece can be tempered.

## Functions

### canPay()

```ts
function canPay(state, price): boolean;
```

Whether the party can pay a price.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `state` | [`GameState`](../state/state.md#gamestate) |
| `price` | [`Price`](#price) |

#### Returns

`boolean`

***

### gearPlaces()

```ts
function gearPlaces(__namedParameters): readonly GearPlace[];
```

The places of all gear the party owns: first what is worn, then the rest.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `__namedParameters` | [`GameState`](../state/state.md#gamestate) |

#### Returns

readonly [`GearPlace`](#gearplace)[]

***

### isForgeOpen()

```ts
function isForgeOpen(content, state): boolean;
```

Whether a script has led the party to a forge.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `state` | [`GameState`](../state/state.md#gamestate) |

#### Returns

`boolean`

***

### isMarked()

```ts
function isMarked(__namedParameters): boolean;
```

Whether the smith has put a mark on a piece.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `__namedParameters` | [`GearPiece`](../party/hero.md#gearpiece) |

#### Returns

`boolean`

***

### missingFor()

```ts
function missingFor(__namedParameters, price): Price;
```

What the party is short of. Nothing is missing when the gold is 0 and there are no materials.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `__namedParameters` | [`GameState`](../state/state.md#gamestate) |
| `price` | [`Price`](#price) |

#### Returns

[`Price`](#price)

***

### nextUpgrade()

```ts
function nextUpgrade(__namedParameters, __namedParameters): Price | null;
```

What the next level of a piece costs, or null when it is as good as it gets.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `__namedParameters` | [`Content`](../state/state.md#content) |
| `__namedParameters` | [`GearPiece`](../party/hero.md#gearpiece) |

#### Returns

[`Price`](#price) \| `null`

***

### pieceAt()

```ts
function pieceAt(__namedParameters, place): GearPiece | null;
```

The piece in a place, or null if there is none.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `__namedParameters` | [`GameState`](../state/state.md#gamestate) |
| `place` | [`GearPlace`](#gearplace) |

#### Returns

[`GearPiece`](../party/hero.md#gearpiece) \| `null`

***

### reforge()

```ts
function reforge(
   state, 
   from, 
   to
): object;
```

Turns one piece into another that keeps its level and its temper. If the party
does not have it, the new piece goes into the armoury.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `state` | [`GameState`](../state/state.md#gamestate) |
| `from` | `string` |
| `to` | `string` |

#### Returns

`object`

| Name | Type |
| ------ | ------ |
| `piece` | [`GearPiece`](../party/hero.md#gearpiece) |
| `state` | [`GameState`](../state/state.md#gamestate) |

***

### temper()

```ts
function temper(
   content, 
   state, 
   place, 
   temperId
): Outcome;
```

Tempers a piece. Whatever it was tempered with before is lost.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `state` | [`GameState`](../state/state.md#gamestate) |
| `place` | [`GearPlace`](#gearplace) |
| `temperId` | \| `"frost"` \| `"storm"` \| `"keen"` \| `"ember"` \| `"ward"` \| `"steadfast"` \| `"thorn"` \| `"tide"` \| `"mirage"` \| `"wellspring"` \| `"echo"` \| `"hearth"` \| `"last"` |

#### Returns

[`Outcome`](../state/events.md#outcome)

***

### tempersFor()

```ts
function tempersFor(
   __namedParameters, 
   __namedParameters, 
   piece
): readonly TemperPlan[];
```

The ways to temper a piece that the party knows, whether or not it can pay for them.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `__namedParameters` | [`Content`](../state/state.md#content) |
| `__namedParameters` | [`GameState`](../state/state.md#gamestate) |
| `piece` | [`GearPiece`](../party/hero.md#gearpiece) |

#### Returns

readonly [`TemperPlan`](#temperplan)[]

***

### upgrade()

```ts
function upgrade(
   content, 
   state, 
   place
): Outcome;
```

Makes a piece one level better. It never fails, and nothing happens if the price is not met.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `state` | [`GameState`](../state/state.md#gamestate) |
| `place` | [`GearPlace`](#gearplace) |

#### Returns

[`Outcome`](../state/events.md#outcome)
