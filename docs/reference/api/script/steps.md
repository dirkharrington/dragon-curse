# script/steps

## Type Aliases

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
  options: readonly object[];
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
  kind: "battle";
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
