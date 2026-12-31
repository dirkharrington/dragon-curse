# script/steps

## Interfaces

### StepOption

One answer as it is written, with everything that comes of it.

#### Properties

| Property | Modifier | Type |
| ------ | ------ | ------ |
| <a id="property-label"></a> `label` | `readonly` | `string` |
| <a id="property-steps"></a> `steps` | `readonly` | readonly [`Step`](#step)[] |
| <a id="property-when"></a> `when?` | `readonly` | readonly [`Condition`](../state/conditions.md#condition)[] |

## Type Aliases

### PlainLine

```ts
type PlainLine = Extract<Instruction, {
  op:   | "learn"
     | "join"
     | "forge"
     | "travel"
     | "spell"
     | "credits"
     | "reforge"
     | "chapter"
     | "music"
     | "walk"
     | "look"
     | "shake"
     | "flash";
}>;
```

Lines that are the same whether or not a script is compiled.

***

### Step

```ts
type Step = 
  | {
  kind: "say";
  speaker: string | null;
  text: string;
}
  | {
  kind: "ask";
  options: readonly StepOption[];
  speaker: string | null;
  text: string;
}
  | {
  kind: "if";
  otherwise: readonly Step[];
  then: readonly Step[];
  when: readonly Condition[];
}
  | {
  flag: string;
  isSet: boolean;
  kind: "set";
}
  | {
  count: number;
  itemId: string;
  kind: "give";
  once: string | null;
}
  | {
  kind: "warp";
  to: Position;
}
  | {
  kind: "sound";
  soundId: string;
}
  | {
  kind: "wait";
  ms: number;
}
  | {
  actorId: string;
  direction: Direction;
  kind: "face";
}
  | {
  amount: number;
  kind: "gold";
}
  | {
  amount: number;
  kind: "pay";
  otherwise: readonly Step[];
  then: readonly Step[];
}
  | {
  count: number;
  itemId: string;
  kind: "take";
  otherwise: readonly Step[];
  then: readonly Step[];
}
  | {
  kind: "line";
  line: PlainLine;
}
  | {
  kind: "rest";
}
  | {
  kind: "shrine";
}
  | {
  kind: "shop";
  shopId: string;
}
  | {
  background: string;
  foes: readonly string[];
  helper?: Helper;
  kind: "battle";
  more?: readonly (readonly string[])[];
  music?: string;
  rounds: number | null;
  share?: Share;
  ways?: {
     otherwise: readonly Step[];
     then: readonly Step[];
  };
};
```

One step of a script as it is written, with choices and branches nested.

#### Union Members

##### Type Literal

```ts
{
  kind: "say";
  speaker: string | null;
  text: string;
}
```

***

##### Type Literal

```ts
{
  kind: "ask";
  options: readonly StepOption[];
  speaker: string | null;
  text: string;
}
```

***

##### Type Literal

```ts
{
  kind: "if";
  otherwise: readonly Step[];
  then: readonly Step[];
  when: readonly Condition[];
}
```

***

##### Type Literal

```ts
{
  flag: string;
  isSet: boolean;
  kind: "set";
}
```

***

##### Type Literal

```ts
{
  count: number;
  itemId: string;
  kind: "give";
  once: string | null;
}
```

***

##### Type Literal

```ts
{
  kind: "warp";
  to: Position;
}
```

***

##### Type Literal

```ts
{
  kind: "sound";
  soundId: string;
}
```

***

##### Type Literal

```ts
{
  kind: "wait";
  ms: number;
}
```

***

##### Type Literal

```ts
{
  actorId: string;
  direction: Direction;
  kind: "face";
}
```

***

##### Type Literal

```ts
{
  amount: number;
  kind: "gold";
}
```

***

##### Type Literal

```ts
{
  amount: number;
  kind: "pay";
  otherwise: readonly Step[];
  then: readonly Step[];
}
```

***

##### Type Literal

```ts
{
  count: number;
  itemId: string;
  kind: "take";
  otherwise: readonly Step[];
  then: readonly Step[];
}
```

***

##### Type Literal

```ts
{
  kind: "line";
  line: PlainLine;
}
```

***

##### Type Literal

```ts
{
  kind: "rest";
}
```

***

##### Type Literal

```ts
{
  kind: "shrine";
}
```

***

##### Type Literal

```ts
{
  kind: "shop";
  shopId: string;
}
```

***

##### Type Literal

```ts
{
  background: string;
  foes: readonly string[];
  helper?: Helper;
  kind: "battle";
  more?: readonly (readonly string[])[];
  music?: string;
  rounds: number | null;
  share?: Share;
  ways?: {
     otherwise: readonly Step[];
     then: readonly Step[];
  };
}
```

| Name | Type | Description |
| ------ | ------ | ------ |
| `background` | `string` | - |
| `foes` | readonly `string`[] | - |
| `helper?` | [`Helper`](../battle/battle.md#helper) | - |
| `kind` | `"battle"` | - |
| `more?` | readonly (readonly `string`[])[] | - |
| `music?` | `string` | - |
| `rounds` | `number` \| `null` | - |
| `share?` | [`Share`](../battle/battle.md#share) | - |
| `ways?` | `object` | With two ways to go on, the battle costs nothing. |
| `ways.otherwise` | readonly [`Step`](#step)[] | - |
| `ways.then` | readonly [`Step`](#step)[] | - |

## Functions

### compileSteps()

```ts
function compileSteps(steps): Script;
```

Flattens nested steps into a list of lines with jumps between them.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `steps` | readonly [`Step`](#step)[] |

#### Returns

[`Script`](instructions.md#script)
