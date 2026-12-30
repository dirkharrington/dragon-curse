# world/direction

## Interfaces

### Point

A square on a map, counted in tiles from the top left.

#### Extended by

- [`Mark`](chart.md#mark)
- [`PlacedProp`](map.md#placedprop)
- [`Actor`](map.md#actor)
- [`Position`](map.md#position)
- [`Exit`](map.md#exit)
- [`Spot`](map.md#spot)

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-x"></a> `x` | `readonly` | `number` |
| <a id="property-y"></a> `y` | `readonly` | `number` |

## Type Aliases

### Direction

```ts
type Direction = typeof DIRECTIONS[number];
```

One of the four ways a character can face.

## Variables

### DIRECTIONS

```ts
const DIRECTIONS: readonly ["up", "down", "left", "right"];
```

The four ways a character can face.

## Functions

### directionTo()

```ts
function directionTo(from, to): "up" | "down" | "left" | "right";
```

The direction in which another square lies. Of two that would do, up and down come first.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `from` | [`Point`](#point) |
| `to` | [`Point`](#point) |

#### Returns

`"up"` \| `"down"` \| `"left"` \| `"right"`

***

### opposite()

```ts
function opposite(direction): "up" | "down" | "left" | "right";
```

The direction that looks back at the given one.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `direction` | `"up"` \| `"down"` \| `"left"` \| `"right"` |

#### Returns

`"up"` \| `"down"` \| `"left"` \| `"right"`

***

### stepFrom()

```ts
function stepFrom(from, direction): Point;
```

The square next to `from` in the given direction.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `from` | [`Point`](#point) |
| `direction` | `"up"` \| `"down"` \| `"left"` \| `"right"` |

#### Returns

[`Point`](#point)
