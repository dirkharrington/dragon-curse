# engine

## Functions

### beginGame()

```ts
function beginGame(content, seed): Outcome;
```

Starts a new game with its opening scene. The same seed gives the same luck.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](state/state.md#content) |
| `seed` | `number` |

#### Returns

[`Outcome`](state/events.md#outcome)

***

### perform()

```ts
function perform(
   content, 
   state, 
   command
): Outcome;
```

The single way to change the game. Takes the state and a command, and returns
the next state with the events that led to it. It never changes its input.
A command that does not fit the moment does nothing.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](state/state.md#content) |
| `state` | [`GameState`](state/state.md#gamestate) |
| `command` | [`Command`](state/events.md#command) |

#### Returns

[`Outcome`](state/events.md#outcome)
