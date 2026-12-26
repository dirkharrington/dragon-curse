# world/autotile

## Variables

### BLOB\_MASKS

```ts
const BLOB_MASKS: readonly number[];
```

The 47 different surroundings, in the order the tile sheet holds them.

## Functions

### blobIndex()

```ts
function blobIndex(mask): number;
```

The place in the tile sheet, from 0 to 46, for a neighbour mask.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `mask` | `number` |

#### Returns

`number`

***

### neighbourMask()

```ts
function neighbourMask(at, matches): number;
```

Which of the eight neighbours of a square match, as one bit each.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `at` | [`Point`](direction.md#point) |
| `matches` | (`point`) => `boolean` |

#### Returns

`number`

***

### variantAt()

```ts
function variantAt(at, count): number;
```

A number from 0 to `count - 1` that is always the same for a square.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `at` | [`Point`](direction.md#point) |
| `count` | `number` |

#### Returns

`number`
