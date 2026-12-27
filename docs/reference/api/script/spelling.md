# script/spelling

## Type Aliases

### Spelling

```ts
type Spelling = Extract<Instruction, {
  op: "spell";
}>;
```

A word that the player has to put together.

## Functions

### openSpelling()

```ts
function openSpelling(__namedParameters, __namedParameters): 
  | {
  hints: readonly string[];
  notes: readonly string[];
  op: "spell";
  word: string;
}
  | null;
```

The word that a script is waiting for, if there is one.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `__namedParameters` | [`Content`](../state/state.md#content) |
| `__namedParameters` | [`GameState`](../state/state.md#gamestate) |

#### Returns

##### Type Literal

```ts
{
  hints: readonly string[];
  notes: readonly string[];
  op: "spell";
  word: string;
}
```

| Name | Type | Description |
| ------ | ------ | ------ |
| `hints` | readonly `string`[] | What helps after so many mistakes, one after the other. |
| `notes` | readonly `string`[] | The sound of every letter, in the order of the word. |
| `op` | `"spell"` | - |
| `word` | `string` | - |

***

`null`

***

### spell()

```ts
function spell(
   content, 
   state, 
   word
): Outcome;
```

Says a word. The script goes on when it is the right one, and otherwise waits for another.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `state` | [`GameState`](../state/state.md#gamestate) |
| `word` | `string` |

#### Returns

[`Outcome`](../state/events.md#outcome)
