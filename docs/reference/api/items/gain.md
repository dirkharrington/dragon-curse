# items/gain

## Functions

### gainItem()

```ts
function gainItem(
   content, 
   state, 
   itemId, 
   count
): GameState | null;
```

The state with an item added to the bag or the armoury, or null when it does not fit.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `state` | [`GameState`](../state/state.md#gamestate) |
| `itemId` | `string` |
| `count` | `number` |

#### Returns

[`GameState`](../state/state.md#gamestate) \| `null`
