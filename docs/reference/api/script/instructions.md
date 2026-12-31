# script/instructions

## Interfaces

### AskOption

One answer the player can pick, and the line it leads to.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-label"></a> `label` | `readonly` | `string` | - |
| <a id="property-target"></a> `target` | `readonly` | `number` | - |
| <a id="property-when"></a> `when?` | `readonly` | readonly [`Condition`](../state/conditions.md#condition)[] | If set, it is only offered while all of this holds. |

***

### ScriptRun

Where a running script has got to.

#### Properties

| Property | Modifier | Type | Description |
| ------ | ------ | ------ | ------ |
| <a id="property-line"></a> `line` | `readonly` | `number` | The line that is waiting for the player. |
| <a id="property-scriptid"></a> `scriptId` | `readonly` | `string` | - |

## Type Aliases

### Instruction

```ts
type Instruction = 
  | {
  op: "say";
  speaker: string | null;
  text: string;
}
  | {
  op: "ask";
  options: readonly AskOption[];
  speaker: string | null;
  text: string;
}
  | {
  op: "jump";
  target: number;
}
  | {
  op: "unless";
  target: number;
  when: readonly Condition[];
}
  | {
  flag: string;
  isSet: boolean;
  op: "set";
}
  | {
  count: number;
  itemId: string;
  once: string | null;
  op: "give";
}
  | {
  op: "warp";
  to: Position;
}
  | {
  op: "sound";
  soundId: string;
}
  | {
  ms: number;
  op: "wait";
}
  | {
  actorId: string;
  direction: Direction;
  op: "face";
}
  | {
  amount: number;
  op: "gold";
}
  | {
  op: "learn";
  xp: number;
}
  | {
  count: number;
  itemId: string;
  op: "take";
  target: number;
}
  | {
  amount: number;
  op: "pay";
  target: number;
}
  | {
  op: "rest";
}
  | {
  op: "shrine";
}
  | {
  op: "shop";
  shopId: string;
}
  | {
  op: "forge";
}
  | {
  op: "travel";
}
  | {
  hints: readonly string[];
  notes: readonly string[];
  op: "spell";
  word: string;
}
  | {
  op: "credits";
}
  | {
  from: string;
  op: "reforge";
  to: string;
}
  | {
  heroId: string;
  op: "join";
}
  | {
  background: string;
  foes: readonly string[];
  helper?: Helper;
  more?: readonly (readonly string[])[];
  music?: string;
  op: "battle";
  rounds: number | null;
  share?: Share;
  trial?: Trial;
}
  | {
  chapter: number;
  op: "chapter";
}
  | {
  op: "music";
  songId: string | null;
}
  | {
  actorId: string;
  op: "walk";
  way: readonly Direction[];
}
  | {
  op: "look";
  way: readonly Direction[];
}
  | {
  ms: number;
  op: "shake";
}
  | {
  ms: number;
  op: "flash";
};
```

One line of a compiled script. Scripts are written as nested steps and
flattened into these, so a running script is only a name and a line number
and can be saved at any point.

#### Union Members

##### Type Literal

```ts
{
  op: "say";
  speaker: string | null;
  text: string;
}
```

***

##### Type Literal

```ts
{
  op: "ask";
  options: readonly AskOption[];
  speaker: string | null;
  text: string;
}
```

***

##### Type Literal

```ts
{
  op: "jump";
  target: number;
}
```

***

##### Type Literal

```ts
{
  op: "unless";
  target: number;
  when: readonly Condition[];
}
```

***

##### Type Literal

```ts
{
  flag: string;
  isSet: boolean;
  op: "set";
}
```

***

##### Type Literal

```ts
{
  count: number;
  itemId: string;
  once: string | null;
  op: "give";
}
```

| Name | Type | Description |
| ------ | ------ | ------ |
| `count` | `number` | - |
| `itemId` | `string` | - |
| `once` | `string` \| `null` | Set together with the gift, so that a chest only opens if it could be emptied. |
| `op` | `"give"` | - |

***

##### Type Literal

```ts
{
  op: "warp";
  to: Position;
}
```

***

##### Type Literal

```ts
{
  op: "sound";
  soundId: string;
}
```

***

##### Type Literal

```ts
{
  ms: number;
  op: "wait";
}
```

***

##### Type Literal

```ts
{
  actorId: string;
  direction: Direction;
  op: "face";
}
```

***

##### Type Literal

```ts
{
  amount: number;
  op: "gold";
}
```

***

##### Type Literal

```ts
{
  op: "learn";
  xp: number;
}
```

Gives everyone experience, as after a battle.

***

##### Type Literal

```ts
{
  count: number;
  itemId: string;
  op: "take";
  target: number;
}
```

Takes items from the bag, or goes to the target when there are not enough.

***

##### Type Literal

```ts
{
  amount: number;
  op: "pay";
  target: number;
}
```

Takes the gold, or goes to the target when there is not enough.

***

##### Type Literal

```ts
{
  op: "rest";
}
```

Gives everyone their health and magic back.

***

##### Type Literal

```ts
{
  op: "shrine";
}
```

Makes this the place where the party wakes up after a defeat.

***

##### Type Literal

```ts
{
  op: "shop";
  shopId: string;
}
```

***

##### Type Literal

```ts
{
  op: "forge";
}
```

A forge to work at.

***

##### Type Literal

```ts
{
  op: "travel";
}
```

The list of shrines to go to. The script only goes on when the party stays.

***

##### Type Literal

```ts
{
  hints: readonly string[];
  notes: readonly string[];
  op: "spell";
  word: string;
}
```

A word to put together, one letter after the other. The script only goes on when it is right.

| Name | Type | Description |
| ------ | ------ | ------ |
| `hints` | readonly `string`[] | What helps after so many mistakes, one after the other. |
| `notes` | readonly `string`[] | The sound of every letter, in the order of the word. |
| `op` | `"spell"` | - |
| `word` | `string` | - |

***

##### Type Literal

```ts
{
  op: "credits";
}
```

Who made the game.

***

##### Type Literal

```ts
{
  from: string;
  op: "reforge";
  to: string;
}
```

Turns a piece of gear into another one that keeps its level and its temper.

***

##### Type Literal

```ts
{
  heroId: string;
  op: "join";
}
```

Somebody joins the party for good, on the level of whoever leads it.

***

##### Type Literal

```ts
{
  background: string;
  foes: readonly string[];
  helper?: Helper;
  more?: readonly (readonly string[])[];
  music?: string;
  op: "battle";
  rounds: number | null;
  share?: Share;
  trial?: Trial;
}
```

A battle that has to be won for the script to go on. With `rounds` it is only a scene, and
with `trial` it costs nothing, and there is a way on for whoever loses as well.

***

##### Type Literal

```ts
{
  chapter: number;
  op: "chapter";
}
```

***

##### Type Literal

```ts
{
  op: "music";
  songId: string | null;
}
```

Plays another song until the party goes somewhere else, or none at all.

***

##### Type Literal

```ts
{
  actorId: string;
  op: "walk";
  way: readonly Direction[];
}
```

Lets somebody walk. They are back in their place when the script is over.

***

##### Type Literal

```ts
{
  op: "look";
  way: readonly Direction[];
}
```

Moves the camera away from the hero, until the script is over. No way at all leads back.

***

##### Type Literal

```ts
{
  ms: number;
  op: "shake";
}
```

***

##### Type Literal

```ts
{
  ms: number;
  op: "flash";
}
```

***

### Script

```ts
type Script = readonly Instruction[];
```

A script that can be run.
