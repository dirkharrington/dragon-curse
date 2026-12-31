# awards/feats

## Interfaces

### FeatNotes

What has to be remembered between two commands.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-fight"></a> `fight` | `readonly` | `FightNotes` | The battle that is being fought, or the last one there was. |
| <a id="property-haspaid"></a> `hasPaid` | `readonly` | `boolean` | Whether somebody has been paid since the script began. |

## Type Aliases

### FeatId

```ts
type FeatId = 
  | "nobody-fell"
  | "bag-shut"
  | "short-fight"
  | "no-wrong-answer"
  | "bare-hands"
  | "ran-from-one"
  | "was-beaten"
  | "wide-awake"
  | "needless-potion";
```

Something that leaves no trace in a game. It has to be seen while it happens.

## Variables

### NO\_NOTES

```ts
const NO_NOTES: FeatNotes;
```

What to remember before anything has happened.

***

### SHORT\_FIGHT

```ts
const SHORT_FIGHT: 8 = 8;
```

The most rounds of a short fight.

## Functions

### watchFeats()

```ts
function watchFeats(
   content, 
   notes, 
   before, 
   command, 
   events
): object;
```

Looks on while somebody plays, and recognises feats. It only ever looks, and cannot
change a game.

#### Parameters

| Parameter | Type | Description |
| ------ | ------ | ------ |
| `content` | [`Content`](../state/state.md#content) | - |
| `notes` | [`FeatNotes`](#featnotes) | - |
| `before` | [`GameState`](../state/state.md#gamestate) | The game as it was before the command. |
| `command` | [`Command`](../state/events.md#command) | - |
| `events` | readonly [`GameEvent`](../state/events.md#gameevent)[] | What came of the command. |

#### Returns

`object`

| Name | Type |
| ------ | ------ |
| `feats` | readonly [`FeatId`](#featid)[] |
| `notes` | [`FeatNotes`](#featnotes) |
