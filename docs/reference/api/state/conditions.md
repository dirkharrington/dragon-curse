# state/conditions

## Interfaces

### Condition

A requirement on one story flag.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-flag"></a> `flag` | `readonly` | `string` | - |
| <a id="property-isset"></a> `isSet` | `readonly` | `boolean` | Whether the flag has to be set, or has to be missing. |

## Type Aliases

### Flags

```ts
type Flags = Readonly<Record<string, true>>;
```

The story flags that are set. A flag that is missing is not set.

## Functions

### meets()

```ts
function meets(flags, conditions): boolean;
```

Whether every condition holds. An empty list always does.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `flags` | [`Flags`](#flags) |
| `conditions` | readonly [`Condition`](#condition)[] |

#### Returns

`boolean`

***

### withFlag()

```ts
function withFlag(
   flags, 
   flag, 
   isSet
): Flags;
```

The flags with one of them set or cleared.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `flags` | [`Flags`](#flags) |
| `flag` | `string` |
| `isSet` | `boolean` |

#### Returns

[`Flags`](#flags)
