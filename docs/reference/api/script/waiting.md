# script/waiting

## Functions

### waitsFor()

```ts
function waitsFor(
   __namedParameters, 
   __namedParameters, 
   op
): boolean;
```

Whether a script is waiting at a line of one kind, such as an open forge.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `__namedParameters` | [`Content`](../state/state.md#content) |
| `__namedParameters` | [`GameState`](../state/state.md#gamestate) |
| `op` | \| `"rest"` \| `"join"` \| `"spell"` \| `"travel"` \| `"say"` \| `"ask"` \| `"jump"` \| `"unless"` \| `"set"` \| `"give"` \| `"warp"` \| `"sound"` \| `"wait"` \| `"face"` \| `"gold"` \| `"learn"` \| `"take"` \| `"pay"` \| `"shrine"` \| `"shop"` \| `"forge"` \| `"credits"` \| `"reforge"` \| `"battle"` \| `"chapter"` \| `"music"` \| `"walk"` \| `"look"` \| `"shake"` \| `"flash"` |

#### Returns

`boolean`
