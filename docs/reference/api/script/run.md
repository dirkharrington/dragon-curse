# script/run

## Functions

### chooseOption()

```ts
function chooseOption(
   content, 
   state, 
   option
): Outcome;
```

Answers the question that is waiting. Ignores answers that do not exist.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `state` | [`GameState`](../state/state.md#gamestate) |
| `option` | `number` |

#### Returns

[`Outcome`](../state/events.md#outcome)

***

### continueScript()

```ts
function continueScript(content, state): Outcome;
```

Goes on after the line that is waiting. Does nothing during a question, or while a word is missing.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `state` | [`GameState`](../state/state.md#gamestate) |

#### Returns

[`Outcome`](../state/events.md#outcome)

***

### runFrom()

```ts
function runFrom(
   content, 
   start, 
   scriptId, 
   from
): Outcome;
```

Runs lines until one has to wait for the player, or the script ends.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `start` | [`GameState`](../state/state.md#gamestate) |
| `scriptId` | `string` |
| `from` | `number` |

#### Returns

[`Outcome`](../state/events.md#outcome)

***

### startScript()

```ts
function startScript(
   content, 
   state, 
   scriptId
): Outcome;
```

Starts a script and runs it up to the first line that waits.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `state` | [`GameState`](../state/state.md#gamestate) |
| `scriptId` | `string` |

#### Returns

[`Outcome`](../state/events.md#outcome)
