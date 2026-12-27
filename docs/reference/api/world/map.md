# world/map

## Interfaces

### Actor

A person or creature that can be spoken to.

#### Extends

- [`Point`](direction.md#point)

#### Properties

| Property | Modifier | Type | Inherited from |
| ------ | ------ | ------ | ------ |
| <a id="property-facing"></a> `facing` | `readonly` | `"up"` \| `"down"` \| `"left"` \| `"right"` | - |
| <a id="property-id"></a> `id` | `readonly` | `string` | - |
| <a id="property-script"></a> `script` | `readonly` | `string` | - |
| <a id="property-sprite"></a> `sprite` | `readonly` | `string` | - |
| <a id="property-when"></a> `when` | `readonly` | readonly [`Condition`](../state/conditions.md#condition)[] | - |
| <a id="property-x"></a> `x` | `readonly` | `number` | [`Point`](direction.md#point).[`x`](direction.md#property-x) |
| <a id="property-y"></a> `y` | `readonly` | `number` | [`Point`](direction.md#point).[`y`](direction.md#property-y) |

***

### Exit

A square that leads to another map.

#### Extends

- [`Point`](direction.md#point)

#### Properties

| Property | Modifier | Type | Inherited from |
| ------ | ------ | ------ | ------ |
| <a id="property-to"></a> `to` | `readonly` | [`Position`](#position) | - |
| <a id="property-x-1"></a> `x` | `readonly` | `number` | [`Point`](direction.md#point).[`x`](direction.md#property-x) |
| <a id="property-y-1"></a> `y` | `readonly` | `number` | [`Point`](direction.md#point).[`y`](direction.md#property-y) |

***

### PlacedProp

A prop placed on a map, by the top left square of its base.

#### Extends

- [`Point`](direction.md#point)

#### Properties

| Property | Modifier | Type | Inherited from |
| ------ | ------ | ------ | ------ |
| <a id="property-prop"></a> `prop` | `readonly` | `string` | - |
| <a id="property-when-1"></a> `when` | `readonly` | readonly [`Condition`](../state/conditions.md#condition)[] | - |
| <a id="property-x-2"></a> `x` | `readonly` | `number` | [`Point`](direction.md#point).[`x`](direction.md#property-x) |
| <a id="property-y-2"></a> `y` | `readonly` | `number` | [`Point`](direction.md#point).[`y`](direction.md#property-y) |

***

### Position

A place in the world: which map, which square and which way to look.

#### Extends

- [`Point`](direction.md#point)

#### Properties

| Property | Modifier | Type | Inherited from |
| ------ | ------ | ------ | ------ |
| <a id="property-facing-1"></a> `facing` | `readonly` | `"up"` \| `"down"` \| `"left"` \| `"right"` | - |
| <a id="property-mapid"></a> `mapId` | `readonly` | `string` | - |
| <a id="property-x-3"></a> `x` | `readonly` | `number` | [`Point`](direction.md#point).[`x`](direction.md#property-x) |
| <a id="property-y-3"></a> `y` | `readonly` | `number` | [`Point`](direction.md#point).[`y`](direction.md#property-y) |

***

### Prop

Something that stands on the ground, such as a tree, a table or a house.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-counter"></a> `counter` | `readonly` | `boolean` | A counter lets you talk to whoever stands behind it. |
| <a id="property-flat"></a> `flat` | `readonly` | `boolean` | Flat props, such as rugs, are always drawn under characters. |
| <a id="property-height"></a> `height` | `readonly` | `number` | - |
| <a id="property-id-1"></a> `id` | `readonly` | `string` | - |
| <a id="property-solid"></a> `solid` | `readonly` | readonly `string`[] | One row of the base per string: `#` blocks the way and `.` does not. |
| <a id="property-width"></a> `width` | `readonly` | `number` | Size of its base in tiles. The picture may be taller. |

***

### Spot

A square that runs a script, by stepping on it or by searching it.

#### Extends

- [`Point`](direction.md#point)

#### Properties

| Property | Modifier | Type | Inherited from |
| ------ | ------ | ------ | ------ |
| <a id="property-id-2"></a> `id` | `readonly` | `string` | - |
| <a id="property-on"></a> `on` | `readonly` | `"touch"` \| `"search"` | - |
| <a id="property-script-1"></a> `script` | `readonly` | `string` | - |
| <a id="property-when-2"></a> `when` | `readonly` | readonly [`Condition`](../state/conditions.md#condition)[] | - |
| <a id="property-x-4"></a> `x` | `readonly` | `number` | [`Point`](direction.md#point).[`x`](direction.md#property-x) |
| <a id="property-y-4"></a> `y` | `readonly` | `number` | [`Point`](direction.md#point).[`y`](direction.md#property-y) |

***

### Terrain

One type of ground.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-id-3"></a> `id` | `readonly` | `string` | - |
| <a id="property-kind"></a> `kind` | `readonly` | [`TerrainKind`](#terrainkind) | - |
| <a id="property-sailable"></a> `sailable?` | `readonly` | `true` | Whether a ship can sail here. |
| <a id="property-slippery"></a> `slippery?` | `readonly` | `true` | Whether nobody can stop here before something is in the way. |
| <a id="property-walkable"></a> `walkable` | `readonly` | `boolean` | - |

***

### WorldMap

One area of the game, ready to be walked on.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-actors"></a> `actors` | `readonly` | readonly [`Actor`](#actor)[] | - |
| <a id="property-exits"></a> `exits` | `readonly` | readonly [`Exit`](#exit)[] | - |
| <a id="property-height-1"></a> `height` | `readonly` | `number` | - |
| <a id="property-id-4"></a> `id` | `readonly` | `string` | - |
| <a id="property-later"></a> `later` | `readonly` | readonly `object`[] | Other music for later in the story. The last one that fits counts. |
| <a id="property-music"></a> `music` | `readonly` | `string` | - |
| <a id="property-name"></a> `name` | `readonly` | `string` | - |
| <a id="property-props"></a> `props` | `readonly` | readonly [`PlacedProp`](#placedprop)[] | - |
| <a id="property-spots"></a> `spots` | `readonly` | readonly [`Spot`](#spot)[] | - |
| <a id="property-terrain"></a> `terrain` | `readonly` | readonly `string`[] | The terrain of every square, row by row. |
| <a id="property-travel"></a> `travel` | `readonly` | `"foot"` \| `"ship"` | How the party gets around. At sea the water is open, and the land is not. |
| <a id="property-weather"></a> `weather` | `readonly` | [`Weather`](#weather) \| `null` | What falls from the sky here, if anything does. |
| <a id="property-width-1"></a> `width` | `readonly` | `number` | - |
| <a id="property-zones"></a> `zones` | `readonly` | `Readonly`\<`Record`\<`string`, `string`\>\> | Where wild creatures live: the area for each terrain that has any. |

## Type Aliases

### TerrainKind

```ts
type TerrainKind = "plain" | "blob" | "wall";
```

How a terrain is drawn: loose tiles, a shape with soft edges, or a wall.

***

### Weather

```ts
type Weather = "snow" | "ash";
```

Something that falls from the sky.

## Functions

### isInside()

```ts
function isInside(map, at): boolean;
```

Whether a square lies on the map.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `map` | [`WorldMap`](#worldmap) |
| `at` | [`Point`](direction.md#point) |

#### Returns

`boolean`

***

### terrainAt()

```ts
function terrainAt(map, at): string | null;
```

The terrain of a square, or null outside the map.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `map` | [`WorldMap`](#worldmap) |
| `at` | [`Point`](direction.md#point) |

#### Returns

`string` \| `null`
