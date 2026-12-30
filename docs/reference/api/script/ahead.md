# script/ahead

## Functions

### stepsAhead()

```ts
function stepsAhead(script, flags): readonly Instruction[];
```

What a script can come to as things are now, whatever the party answers and whether it
can pay or not. Flags that the script itself sets on the way do not count yet.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `script` | [`Script`](instructions.md#script) |
| `flags` | [`Flags`](../state/conditions.md#flags) |

#### Returns

readonly [`Instruction`](instructions.md#instruction)[]
