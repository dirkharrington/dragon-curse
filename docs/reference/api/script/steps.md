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
  music?: string;
  rounds: number | null;
};
```

One step of a script as it is written, with choices and branches nested.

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
