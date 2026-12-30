# world/chart

## Interfaces

### Mark

Something that is marked on the map. Its place is the middle of its squares.

#### Extends

- [`Point`](direction.md#point)

#### Properties

| Property | Modifier | Type | Description | Inherited from |
| ------ | ------ | ------ | ------ | ------ |
| <a id="property-id"></a> `id` | `readonly` | `string` | - | - |
| <a id="property-isdoor"></a> `isDoor?` | `readonly` | `boolean` | Whether a way is the door of a house. | - |
| <a id="property-offers"></a> `offers` | `readonly` | readonly (`"shrine"` \| `"shop"` \| `"inn"` \| `"anvil"`)[] | What there is, or for a way into a house, what there is behind the door. | - |
| <a id="property-shopid"></a> `shopId?` | `readonly` | `string` | The shop, if there is one right here. | - |
| <a id="property-to"></a> `to?` | `readonly` | `string` \| `null` | Where a way leads, or null while nobody has been there. Whatever is not a way leads nowhere. | - |
| <a id="property-x"></a> `x` | `readonly` | `number` | - | [`Point`](direction.md#point).[`x`](direction.md#property-x) |
| <a id="property-y"></a> `y` | `readonly` | `number` | - | [`Point`](direction.md#point).[`y`](direction.md#property-y) |

***

### Region

Part of the world, with everything in it. Every map belongs to exactly one.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-about"></a> `about` | `readonly` | `string` | What it is like there, for the map. |
| <a id="property-inside"></a> `inside` | `readonly` | readonly `string`[] | Houses, and maps that are only another side of a place in the list. It leaves them out. |
| <a id="property-name"></a> `name` | `readonly` | `string` | - |
| <a id="property-places"></a> `places` | `readonly` | readonly `string`[] | The maps that the list of places shows, in the order of the story. |
| <a id="property-secret"></a> `secret` | `readonly` | readonly `string`[] | What nobody should learn from a map: these places, and the ways to them. |

## Type Aliases

### Offer

```ts
type Offer = typeof OFFERS[number];
```

Something that the party can get somewhere.

## Variables

### OFFERS

```ts
const OFFERS: readonly ["shrine", "inn", "anvil", "shop"];
```

What the party can get somewhere, from what it needs most to what it needs least.

## Functions

### knownPlaces()

```ts
function knownPlaces(__namedParameters, __namedParameters): readonly string[];
```

The places of a region that the party has been to. Secret ones are not among them.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `__namedParameters` | [`GameState`](../state/state.md#gamestate) |
| `__namedParameters` | [`Region`](#region) |

#### Returns

readonly `string`[]

***

### marksOn()

```ts
function marksOn(
   content, 
   state, 
   mapId
): readonly Mark[];
```

What is marked on a map: first what the party can get there, then the ways out. Only
what has been seen is there, and never a way to a secret.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `state` | [`GameState`](../state/state.md#gamestate) |
| `mapId` | `string` |

#### Returns

readonly [`Mark`](#mark)[]

***

### placeOf()

```ts
function placeOf(content, mapId): string | undefined;
```

The place in the list of a region that a map is a part of: itself, its other side, or the town around a house.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `mapId` | `string` |

#### Returns

`string` \| `undefined`

***

### regionOf()

```ts
function regionOf(__namedParameters, mapId): Region | undefined;
```

The region of a map.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `__namedParameters` | [`Content`](../state/state.md#content) |
| `mapId` | `string` |

#### Returns

[`Region`](#region) \| `undefined`
