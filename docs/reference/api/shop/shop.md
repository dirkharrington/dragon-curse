# shop/shop

## Interfaces

### Shop

Someone who sells things.

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-id"></a> `id` | `readonly` | `string` |
| <a id="property-name"></a> `name` | `readonly` | `string` |
| <a id="property-stock"></a> `stock` | `readonly` | readonly `string`[] |

## Variables

### GEAR\_AT\_ONCE

```ts
const GEAR_AT_ONCE: 9 = 9;
```

The most pieces of gear that can be bought at once.

## Functions

### buy()

```ts
function buy(
   content, 
   state, 
   itemId, 
   count
): Outcome;
```

Buys something from the shop that is open.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `state` | [`GameState`](../state/state.md#gamestate) |
| `itemId` | `string` |
| `count` | `number` |

#### Returns

[`Outcome`](../state/events.md#outcome)

***

### mostToBuy()

```ts
function mostToBuy(
   content, 
   __namedParameters, 
   itemId
): object;
```

How many of an item can be bought, and what stands in the way of more.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `__namedParameters` | [`GameState`](../state/state.md#gamestate) |
| `itemId` | `string` |

#### Returns

`object`

| Name | Type |
| ------ | ------ |
| `count` | `number` |
| `limit` | `"gold"` \| `"room"` |

***

### openShop()

```ts
function openShop(content, __namedParameters): Shop | null;
```

The shop that is open, if a script has opened one.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `__namedParameters` | [`GameState`](../state/state.md#gamestate) |

#### Returns

[`Shop`](#shop) \| `null`

***

### sell()

```ts
function sell(
   content, 
   state, 
   itemId, 
   count
): Outcome;
```

Sells items from the bag to the shop that is open.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `state` | [`GameState`](../state/state.md#gamestate) |
| `itemId` | `string` |
| `count` | `number` |

#### Returns

[`Outcome`](../state/events.md#outcome)

***

### sellGear()

```ts
function sellGear(
   content, 
   state, 
   piece
): Outcome;
```

Sells one piece of gear from the armoury to the shop that is open.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `state` | [`GameState`](../state/state.md#gamestate) |
| `piece` | `number` |

#### Returns

[`Outcome`](../state/events.md#outcome)

***

### sellingPrice()

```ts
function sellingPrice(__namedParameters): number | null;
```

What a shop pays for something, or null if it is never traded.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `__namedParameters` | [`Item`](../items/bag.md#item) |

#### Returns

`number` \| `null`
