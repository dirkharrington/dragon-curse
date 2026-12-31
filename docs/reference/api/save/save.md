# save/save

## Interfaces

### Save

A saved game, with what the list of saves shows about it.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-awards"></a> `awards?` | `readonly` | readonly `string`[] | The awards of the player, by ID, so that they come along to another device. They are no part of the game. Saves from before 1.8 have none. |
| <a id="property-savedat"></a> `savedAt` | `readonly` | `number` | When it was saved, in milliseconds since 1970. |
| <a id="property-seconds"></a> `seconds` | `readonly` | `number` | How long the game has been played. |
| <a id="property-state"></a> `state` | `readonly` | [`GameState`](../state/state.md#gamestate) | - |

***

### SaveSummary

What a list of saves shows about one of them.

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-chapter"></a> `chapter` | `readonly` | `number` |
| <a id="property-level"></a> `level` | `readonly` | `number` |
| <a id="property-place"></a> `place` | `readonly` | `string` |
| <a id="property-seconds-1"></a> `seconds` | `readonly` | `number` |

## Type Aliases

### SaveReading

```ts
type SaveReading = 
  | {
  isOk: true;
  save: Save;
}
  | {
  isOk: false;
  why: "damaged" | "newer";
};
```

A save that was read, or the reason why it could not be.

#### Union Members

##### Type Literal

```ts
{
  isOk: true;
  save: Save;
}
```

***

##### Type Literal

```ts
{
  isOk: false;
  why: "damaged" | "newer";
}
```

`newer` was written by a later version of the game.

***

### Upgrade

```ts
type Upgrade = (save, content) => unknown;
```

Turns what one version saved into what the next one expects.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `save` | `unknown` |
| `content` | [`Content`](../state/state.md#content) |

#### Returns

`unknown`

## Variables

### SAVE\_VERSION

```ts
const SAVE_VERSION: 3 = 3;
```

The version of the save format. Raise it whenever `GameState` changes in a way
that an old save does not fit, and add the step that upgrades old saves to
`UPGRADES`. See docs/save-format.md.

***

### UPGRADES

```ts
const UPGRADES: Readonly<Record<number, Upgrade>>;
```

The step from each old version to the one after it.

## Functions

### canSave()

```ts
function canSave(state): boolean;
```

Whether the game can be saved now: not in the middle of a battle or a talk.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `state` | [`GameState`](../state/state.md#gamestate) |

#### Returns

`boolean`

***

### checksum()

```ts
function checksum(text): string;
```

A short number that changes when the text does.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `text` | `string` |

#### Returns

`string`

***

### readSave()

```ts
function readSave(
   content, 
   text, 
   version?, 
   upgrades?
): SaveReading;
```

Reads a save, upgrades it if it is old, and never throws.

#### Parameters

| Parameter | Type | Default value |
| ------ | ------ | ------ |
| `content` | [`Content`](../state/state.md#content) | `undefined` |
| `text` | `string` | `undefined` |
| `version?` | `number` | `SAVE_VERSION` |
| `upgrades?` | `Readonly`\<`Record`\<`number`, [`Upgrade`](#upgrade)\>\> | `UPGRADES` |

#### Returns

[`SaveReading`](#savereading)

***

### summarise()

```ts
function summarise(content, __namedParameters): SaveSummary;
```

The facts that tell one save from another.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `__namedParameters` | [`Save`](#save) |

#### Returns

[`SaveSummary`](#savesummary)

***

### writeSave()

```ts
function writeSave(save): string;
```

Writes a save as text.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `save` | [`Save`](#save) |

#### Returns

`string`
