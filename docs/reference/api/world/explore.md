# world/explore

## Functions

### canEnter()

```ts
function canEnter(
   content, 
   map, 
   flags, 
   at
): boolean;
```

Whether the party can step onto a square right now.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `map` | [`WorldMap`](map.md#worldmap) |
| `flags` | [`Flags`](../state/conditions.md#flags) |
| `at` | [`Point`](direction.md#point) |

#### Returns

`boolean`

***

### currentMap()

```ts
function currentMap(content, state): WorldMap;
```

The map the party is on.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `state` | [`GameState`](../state/state.md#gamestate) |

#### Returns

[`WorldMap`](map.md#worldmap)

***

### interact()

```ts
function interact(content, state): Outcome;
```

Talks to whoever is in front, or searches the square in front or underfoot.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `state` | [`GameState`](../state/state.md#gamestate) |

#### Returns

[`Outcome`](../state/events.md#outcome)

***

### isOpenGround()

```ts
function isOpenGround(
   content, 
   map, 
   flags, 
   at
): boolean;
```

Whether the ground and the props leave a square free, ignoring people.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `map` | [`WorldMap`](map.md#worldmap) |
| `flags` | [`Flags`](../state/conditions.md#flags) |
| `at` | [`Point`](direction.md#point) |

#### Returns

`boolean`

***

### isSlippery()

```ts
function isSlippery(
   content, 
   map, 
   at
): boolean;
```

Whether nobody can stop on a square before something is in the way.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `map` | [`WorldMap`](map.md#worldmap) |
| `at` | [`Point`](direction.md#point) |

#### Returns

`boolean`

***

### move()

```ts
function move(
   content, 
   state, 
   direction, 
   encounterRate?
): Outcome;
```

Takes one step, or only turns when the way is blocked. On ice, one step leads to the
next until something is in the way. `encounterRate` is how much a step counts towards
the next battle.

#### Parameters

| Parameter | Type | Default value |
| ------ | ------ | ------ |
| `content` | [`Content`](../state/state.md#content) | `undefined` |
| `state` | [`GameState`](../state/state.md#gamestate) | `undefined` |
| `direction` | `"up"` \| `"down"` \| `"left"` \| `"right"` | `undefined` |
| `encounterRate?` | `number` | `1` |

#### Returns

[`Outcome`](../state/events.md#outcome)

***

### musicOf()

```ts
function musicOf(map, flags): string;
```

The song that belongs to a map at this point of the story.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `map` | [`WorldMap`](map.md#worldmap) |
| `flags` | [`Flags`](../state/conditions.md#flags) |

#### Returns

`string`

***

### personInFront()

```ts
function personInFront(content, state): Actor | undefined;
```

The person in front of the party, also when a counter stands between them.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `state` | [`GameState`](../state/state.md#gamestate) |

#### Returns

[`Actor`](map.md#actor) \| `undefined`

***

### visibleActors()

```ts
function visibleActors(map, flags): readonly Actor[];
```

The people who are on the map at this point of the story.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `map` | [`WorldMap`](map.md#worldmap) |
| `flags` | [`Flags`](../state/conditions.md#flags) |

#### Returns

readonly [`Actor`](map.md#actor)[]

***

### visibleProps()

```ts
function visibleProps(map, flags): readonly PlacedProp[];
```

The props that are on the map at this point of the story.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `map` | [`WorldMap`](map.md#worldmap) |
| `flags` | [`Flags`](../state/conditions.md#flags) |

#### Returns

readonly [`PlacedProp`](map.md#placedprop)[]
