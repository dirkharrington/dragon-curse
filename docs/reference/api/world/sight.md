# world/sight

## Type Aliases

### Seen

```ts
type Seen = Readonly<Record<string, string>>;
```

What the party has seen of every place it has been to, by the ID of the map. It is a
text such as `5x4:_`: the size of the map, and then six blocks in every letter.

## Variables

### BLOCK

```ts
const BLOCK: 2 = 2;
```

Squares are kept in blocks of so many by so many, or saves would become twice as long.

***

### SIGHT

```ts
const SIGHT: object;
```

How many squares fit on the screen at once.

#### Type Declaration

| Name | Type | Default value |
| ------ | ------ | ------ |
| <a id="property-height"></a> `height` | `13.5` | `13.5` |
| <a id="property-width"></a> `width` | `24` | `24` |

## Functions

### fitsSight()

```ts
function fitsSight(map, sight): sight is string;
```

Whether a text says what was seen of this map, and not of one that had another size.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `map` | [`WorldMap`](map.md#worldmap) |
| `sight` | `unknown` |

#### Returns

`sight is string`

***

### isSeen()

```ts
function isSeen(
   map, 
   sight, 
   __namedParameters
): boolean;
```

Whether a square of a map has been seen.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `map` | [`WorldMap`](map.md#worldmap) |
| `sight` | `string` \| `undefined` |
| `__namedParameters` | [`Point`](direction.md#point) |

#### Returns

`boolean`

***

### isUnseen()

```ts
function isUnseen(map, sight): boolean;
```

Whether nothing of a map has been seen so far.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `map` | [`WorldMap`](map.md#worldmap) |
| `sight` | `string` |

#### Returns

`boolean`

***

### lookAround()

```ts
function lookAround(
   map, 
   sight, 
   at
): string;
```

Adds what somebody sees of a map from a square. It is the very same text if they have seen it all before.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `map` | [`WorldMap`](map.md#worldmap) |
| `sight` | `string` \| `undefined` |
| `at` | [`Point`](direction.md#point) |

#### Returns

`string`

***

### unseen()

```ts
function unseen(map): string;
```

What somebody knows of a map who has only heard of it.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `map` | [`WorldMap`](map.md#worldmap) |

#### Returns

`string`

***

### withSight()

```ts
function withSight(
   content, 
   seen, 
   mapId, 
   at
): Seen;
```

Adds what somebody sees from a square to all that has been seen.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `seen` | [`Seen`](#seen) |
| `mapId` | `string` |
| `at` | [`Point`](direction.md#point) |

#### Returns

[`Seen`](#seen)

***

### withSights()

```ts
function withSights(
   content, 
   from, 
   __namedParameters
): Outcome;
```

Adds everything that came into sight on the way, wherever that led.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `from` | `string` |
| `__namedParameters` | [`Outcome`](../state/events.md#outcome) |

#### Returns

[`Outcome`](../state/events.md#outcome)
