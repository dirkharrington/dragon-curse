# rng/rng

## Classes

### Dice

Rolls numbers from an `RngState`. Read `state` afterwards and store it.

#### Constructors

##### Constructor

```ts
new Dice(state): Dice;
```

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `state` | [`RngState`](#rngstate) |

###### Returns

[`Dice`](#dice)

#### Accessors

##### state

###### Get Signature

```ts
get state(): RngState;
```

Where every stream has got to.

###### Returns

[`RngState`](#rngstate)

#### Methods

##### chance()

```ts
chance(stream, probability): boolean;
```

True with the given probability, where 0 is never and 1 is always.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `stream` | `"battle"` \| `"loot"` \| `"encounter"` |
| `probability` | `number` |

###### Returns

`boolean`

##### fraction()

```ts
fraction(stream): number;
```

A number from 0 up to, but not including, 1.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `stream` | `"battle"` \| `"loot"` \| `"encounter"` |

###### Returns

`number`

##### int()

```ts
int(
   stream, 
   min, 
   max
): number;
```

A whole number from `min` to `max`, both included.

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `stream` | `"battle"` \| `"loot"` \| `"encounter"` |
| `min` | `number` |
| `max` | `number` |

###### Returns

`number`

##### pick()

```ts
pick<T>(stream, list): T;
```

One entry of a list, all equally likely.

###### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-t"></a> `T` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `stream` | `"battle"` \| `"loot"` \| `"encounter"` |
| `list` | readonly `T`[] |

###### Returns

`T`

##### weighted()

```ts
weighted<T>(stream, list): T;
```

One entry of a list, where twice the weight is twice as likely.

###### Type Parameters

| Type Parameter |
| ------ |
| <a id="type-parameter-t-1"></a> `T` *extends* `object` |

###### Parameters

| Parameter | Type |
| ------ | ------ |
| `stream` | `"battle"` \| `"loot"` \| `"encounter"` |
| `list` | readonly `T`[] |

###### Returns

`T`

## Type Aliases

### RngState

```ts
type RngState = Readonly<Record<RngStream, number>>;
```

The position of every stream, as plain numbers so that it can be saved.

***

### RngStream

```ts
type RngStream = typeof RNG_STREAMS[number];
```

The name of one stream.

## Variables

### RNG\_STREAMS

```ts
const RNG_STREAMS: readonly ["battle", "loot", "encounter"];
```

The independent streams of randomness.

## Functions

### createRng()

```ts
function createRng(seed): RngState;
```

Makes a fresh set of streams from one seed.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `seed` | `number` |

#### Returns

[`RngState`](#rngstate)
