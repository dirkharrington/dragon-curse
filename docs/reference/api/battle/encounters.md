# battle/encounters

## Functions

### riskEncounter()

```ts
function riskEncounter(
   content, 
   state, 
   zoneId, 
   rate
): Outcome;
```

Counts a step through an area where wild creatures live, and starts a battle
when it was the last quiet one. `rate` is how much a step counts: 1 is normal,
and less means fewer battles.

#### Parameters

| Parameter | Type |
| ------ | ------ |
| `content` | [`Content`](../state/state.md#content) |
| `state` | [`GameState`](../state/state.md#gamestate) |
| `zoneId` | `string` |
| `rate` | `number` |

#### Returns

[`Outcome`](../state/events.md#outcome)
