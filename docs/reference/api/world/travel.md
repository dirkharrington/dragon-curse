# world/travel

## Interfaces

### TravelPlace

A shrine the party can go to from any other one, once it has been there.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-about"></a> `about` | `readonly` | `string` | - |
| <a id="property-id"></a> `id` | `readonly` | `string` | - |
| <a id="property-name"></a> `name` | `readonly` | `string` | - |
| <a id="property-region"></a> `region` | `readonly` | `string` | - |
| <a id="property-to"></a> `to` | `readonly` | [`Position`](map.md#position) | In front of the shrine. There is only one on a map. |
| <a id="property-when"></a> `when` | `readonly` | readonly [`Condition`](../state/conditions.md#condition)[] | What the story looks like once the party has been there. |

## Functions

### isHere()

```ts
function isHere(__namedParameters, __namedParameters): boolean;
```

Whether the party is already there.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `__namedParameters` | [`GameState`](../state/state.md#gamestate) |
| `__namedParameters` | [`TravelPlace`](#travelplace) |

#### Returns

`boolean`

***

### isTravelOpen()

```ts
function isTravelOpen(content, state): boolean;
```

Whether a script has led the party to the list of places.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `state` | [`GameState`](../state/state.md#gamestate) |

#### Returns

`boolean`

***

### travel()

```ts
function travel(
   content, 
   state, 
   placeId
): Outcome;
```

Takes the party to another shrine, where it then wakes up after a defeat.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `state` | [`GameState`](../state/state.md#gamestate) |
| `placeId` | `string` |

#### Returns

[`Outcome`](../state/events.md#outcome)

***

### travelPlaces()

```ts
function travelPlaces(__namedParameters, __namedParameters): readonly TravelPlace[];
```

The places where the party has been, in the order of the story.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `__namedParameters` | [`Content`](../state/state.md#content) |
| `__namedParameters` | [`GameState`](../state/state.md#gamestate) |

#### Returns

readonly [`TravelPlace`](#travelplace)[]
